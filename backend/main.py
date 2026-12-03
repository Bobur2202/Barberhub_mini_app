import os
import html
import hmac
import json
import re
import uuid
import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import List, Literal, Optional, Union
from pydantic import BaseModel, Field as PydanticField
from fastapi import FastAPI, HTTPException, Header, Query, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from sqlalchemy.ext.asyncio import AsyncSession

from db.session import AsyncSessionLocal, get_db
from db.models import BarberORM, PaymentORM
from services import admin_service, appointment_service, barber_service, payment_service, user_service
from database import (
    Barber,
    BarberCreate,
    Service,
    ReviewCreate,
    Appointment,
    AppointmentCreate,
    AppointmentStatus,
)
from auth import current_user, is_super_admin_user, is_owner_user, get_owner_id
from bot import (
    bot,
    dp,
    send_appointment_notification_to_barber,
    send_appointment_status_to_client,
    send_appointment_reminder_to_client,
)
from sms_service import send_sms

async def reminder_worker():
    """Har 60 soniyada 1 soat qolgan navbatlarni tekshirib, eslatma jo'natadi va muddati o'tgan obunalarni yopadi"""
    last_expiry_date = None
    while True:
        try:
            await check_and_send_reminders()
            today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            if last_expiry_date != today_str:
                async with AsyncSessionLocal() as db:
                    await payment_service.expire_subscriptions_and_promotions(db)
                last_expiry_date = today_str
        except Exception as err:
            print(f"[REMINDER WORKER] Xatolik: {err}")
        await asyncio.sleep(60)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI bilan birgalikda Telegram bot (faqat BOT_MODE=polling) va Eslatma xizmatini ishga tushirish"""
    bot_task = None
    reminder_task = None
    if os.getenv("RUN_BACKGROUND_WORKERS", "false").lower() == "true":
        reminder_task = asyncio.create_task(reminder_worker())

    bot_mode = os.getenv("BOT_MODE", "webhook").lower()
    if bot and bot_mode == "polling":
        print("[INFO] Telegram Bot polling (BOT_MODE=polling) ishga tushmoqda...")
        bot_task = asyncio.create_task(dp.start_polling(bot))
    yield
    if bot:
        print("[INFO] Telegram Bot to'xtatilmoqda...")
        await bot.session.close()
        if bot_task:
            bot_task.cancel()
    if reminder_task:
        reminder_task.cancel()

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="BarberHub SaaS API",
    description="Erkaklar sartaroshxonalari Telegram Mini-App backend platformasi",
    version="1.0.0",
    lifespan=lifespan
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Enable CORS for Mini-App Frontend (from CORS_ORIGINS env, no wildcard with credentials)
_raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
_cors_origins = [o.strip() for o in _raw_origins.split(",") if o.strip() and o.strip() != "*"]
if not _cors_origins:
    _cors_origins = ["http://localhost:5173"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

async def require_super_admin(
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    admins = await admin_service.list_super_admins(db)
    if not is_super_admin_user(user["id"], admins):
        raise HTTPException(
            status_code=403,
            detail="Kirish taqiqlangan! Bu sahifa faqat platforma egasi va super adminlar uchun.",
        )
    return user


def require_owner(user: dict = Depends(current_user)) -> dict:
    if not is_owner_user(user["id"]):
        raise HTTPException(
            status_code=403,
            detail="Faqat platforma egasi (Owner) ushbu amalni bajara oladi!",
        )
    return user


async def get_barber_for_owner(
    barber_id: str,
    user: dict,
    db: AsyncSession,
) -> BarberORM:
    barber = await barber_service.get_barber_orm(db, barber_id)
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")
    admins = await admin_service.list_super_admins(db)
    if str(barber.telegram_id) != str(user["id"]) and not is_super_admin_user(user["id"], admins):
        raise HTTPException(
            status_code=403,
            detail="Sizda ushbu usta profilini o'zgartirish huquqi yo'q!",
        )
    return barber

@app.get("/")
def home():
    return {
        "status": "online",
        "service": "BarberHub API",
        "endpoints": ["/api/barbers", "/api/appointments", "/api/barbers/by-telegram/me"]
    }


@app.get("/api/barbers", response_model=List[Barber])
async def get_barbers(query: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    """Katalog uchun barcha sartaroshlarni qaytarish."""
    return await barber_service.list_barbers(db, query=query)


@app.get("/api/barbers/by-telegram/me", response_model=Barber)
async def get_my_barber(
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """Token orqali joriy foydalanuvchining usta profilini olish"""
    b = await barber_service.get_barber_by_telegram(db, int(user["id"]))
    if not b:
        raise HTTPException(status_code=404, detail="Bu Telegram ID ga tegishli usta topilmadi")
    return barber_service.barber_orm_to_schema(b)


@app.get("/api/barbers/by-telegram/{telegram_id}", response_model=Barber)
async def get_barber_by_telegram_id(
    telegram_id: int,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    admins = await admin_service.list_super_admins(db)
    if int(user["id"]) != int(telegram_id) and not is_super_admin_user(user["id"], admins):
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    b = await barber_service.get_barber_by_telegram(db, int(telegram_id))
    if not b:
        raise HTTPException(status_code=404, detail="Bu Telegram ID ga tegishli usta topilmadi")
    return barber_service.barber_orm_to_schema(b)


@app.get("/api/barbers/{barber_id}", response_model=Barber)
async def get_barber_details(barber_id: str, db: AsyncSession = Depends(get_db)):
    b = await barber_service.get_barber_orm(db, barber_id)
    if not b:
        raise HTTPException(status_code=404, detail="Usta topilmadi")
    return barber_service.barber_orm_to_schema(b)


@app.get("/api/barbers/{barber_id}/availability")
async def get_barber_availability(
    barber_id: str,
    date: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$"),
    service_id: str = Query(...),
    companion_service_id: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    barber = await barber_service.get_barber_orm(db, barber_id)
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")
    service = next((s for s in barber.services if s.id == service_id), None)
    if not service:
        raise HTTPException(status_code=404, detail="Xizmat topilmadi")
    companion_service = None
    if companion_service_id:
        companion_service = next((s for s in barber.services if s.id == companion_service_id), None)
        if not companion_service:
            raise HTTPException(status_code=404, detail="Ikkinchi xizmat topilmadi")

    slots = await appointment_service.compute_availability(
        db=db,
        barber=barber,
        date_str=date,
        service=service,
        companion_service=companion_service,
    )
    return {"date": date, "barber_id": barber.id, "slots": slots}


@app.post("/api/appointments", response_model=Appointment, status_code=201)
@limiter.limit("10/minute")
async def create_appointment(
    request: Request,
    data: AppointmentCreate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mijoz navbat band qilganda DB ga saqlash va Telegram orqali ustaga bildirishnoma jo'natish."""
    apt, total_price, barber = await appointment_service.create_appointment_atomic(
        db=db,
        barber_id=data.barber_id,
        service_id=data.service_id,
        data=data,
        client_telegram_id=int(user["id"]),
    )
    apt_schema = appointment_service.appointment_orm_to_schema(apt, override_price=total_price)

    if barber.telegram_id:
        try:
            await send_appointment_notification_to_barber(
                bot=bot,
                barber_chat_id=barber.telegram_id,
                appointment_data=apt_schema.model_dump(),
            )
        except Exception as err:
            print(f"Telegram notification xatolik: {err}")

    return apt_schema


@app.post("/api/appointments/{appointment_id}/call-client")
async def call_client_to_chair(
    appointment_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    a = await appointment_service.get_appointment_by_id(db, appointment_id)
    if not a:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    await get_barber_for_owner(a.barber_id, user, db)
    a.queue_status = "ready_call"
    await db.commit()

    if bot and a.client_telegram_id:
        try:
            await bot.send_message(
                chat_id=a.client_telegram_id,
                text=(
                    f"🎉 <b>NAVBATINGIZ TAYYOR!</b>\n\n"
                    f"Hurmatli {html.escape(a.client_name)}, usta <b>{html.escape(a.barber_name)}</b> sizni kutmoqda ✂️\n"
                    f"Iltimos, sartaroshxonaga kiring!\n"
                ),
                parse_mode="HTML",
            )
        except Exception as e:
            print(f"Call client notification error: {e}")

    return {
        "success": True,
        "appointment_id": appointment_id,
        "queue_status": "ready_call",
        "message": f"{a.client_name} ga 'Navbatingiz yetib keldi' xabari yuborildi!",
    }


@app.get("/api/admin/appointments", response_model=List[Appointment])
async def get_admin_appointments(
    barber_id: Optional[str] = None,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    if barber_id:
        barber = await get_barber_for_owner(barber_id, user, db)
        return await appointment_service.list_appointments_for_barber(db, barber.id)
    return await appointment_service.list_appointments_for_owner_tg(db, int(user["id"]))


@app.patch("/api/admin/appointments/{appointment_id}/status")
async def update_appointment_status(
    appointment_id: str,
    status: AppointmentStatus = Query(...),
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    a = await appointment_service.get_appointment_by_id(db, appointment_id)
    if not a:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    await get_barber_for_owner(a.barber_id, user, db)
    appointment_service.validate_status_transition(a.status, status.value)
    a.status = status.value
    await db.commit()
    await db.refresh(a)

    apt_schema = appointment_service.appointment_orm_to_schema(a)
    if a.client_telegram_id:
        try:
            await send_appointment_status_to_client(
                bot=bot,
                client_chat_id=a.client_telegram_id,
                appointment_data=apt_schema.model_dump(),
                status=status.value,
            )
        except Exception as err:
            print(f"Mijozga bildirishnoma xatolik: {err}")
    return apt_schema


async def trigger_reminder_for_appointment(a, db: AsyncSession) -> dict:
    results = {"telegram": False, "sms": False}
    apt_schema = appointment_service.appointment_orm_to_schema(a)

    if a.client_telegram_id:
        try:
            await send_appointment_reminder_to_client(
                bot=bot,
                client_chat_id=a.client_telegram_id,
                appointment_data=apt_schema.model_dump(),
                minutes_left=60,
            )
            results["telegram"] = True
        except Exception as e:
            print(f"Telegram reminder xatosi: {e}")
    elif a.client_phone:
        try:
            sms_text = (
                f"BarberHub: Eslatma! Soat {a.time_slot} da usta {a.barber_name} qabuliga "
                f"navbatingiz bor ({a.service_name}). Sartaroshxonaga o'z vaqtida kelishingizni so'raymiz!"
            )
            sms_res = await send_sms(phone=a.client_phone, message=sms_text)
            results["sms"] = sms_res.get("success", False)
            a.sms_sent = True
        except Exception as e:
            print(f"SMS reminder xatosi: {e}")

    a.reminder_sent = True
    await db.commit()
    return results


async def check_and_send_reminders():
    async with AsyncSessionLocal() as db:
        pending = await appointment_service.list_pending_reminders(db)
        for a in pending:
            try:
                await trigger_reminder_for_appointment(a, db)
            except Exception as err:
                print(f"Reminder hisoblash xatosi: {err}")


@app.post("/api/admin/appointments/{appointment_id}/send-reminder")
async def send_manual_reminder(
    appointment_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    a = await appointment_service.get_appointment_by_id(db, appointment_id)
    if not a:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    await get_barber_for_owner(a.barber_id, user, db)
    results = await trigger_reminder_for_appointment(a, db)
    return {
        "success": True,
        "appointment_id": appointment_id,
        "telegram_sent": results["telegram"],
        "sms_sent": results["sms"],
        "message": "Eslatma ham Telegram, ham SMS orqali muvaffaqiyatli jo'natildi!",
    }


class ScheduleUpdate(BaseModel):
    is_working_today: bool = True
    days_off: List[str] = []
    work_hours: Optional[dict] = None
    break_time: Optional[dict] = None


@app.put("/api/barbers/{barber_id}/schedule")
async def update_barber_schedule(
    barber_id: str,
    data: ScheduleUpdate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    barber.is_working_today = data.is_working_today
    barber.days_off = data.days_off
    if data.work_hours:
        barber.work_hours = data.work_hours
    if data.break_time:
        barber.break_time = data.break_time
    await db.commit()
    return {
        "success": True,
        "is_working_today": barber.is_working_today,
        "days_off": barber.days_off,
        "work_hours": barber.work_hours,
        "break_time": barber.break_time,
    }


class RescheduleRequest(BaseModel):
    date_str: str = PydanticField(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_slot: str = PydanticField(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


@app.patch("/api/appointments/{appointment_id}/reschedule")
async def reschedule_appointment(
    appointment_id: str,
    data: RescheduleRequest,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    a = await appointment_service.get_appointment_by_id(db, appointment_id)
    if not a:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    is_client = a.client_telegram_id is not None and int(a.client_telegram_id) == int(user["id"])
    if not is_client:
        await get_barber_for_owner(a.barber_id, user, db)

    barber = await barber_service.get_barber_orm(db, a.barber_id)
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")

    old_date, old_time = a.date_str, a.time_slot
    a = await appointment_service.reschedule_appointment_atomic(
        db=db,
        apt=a,
        barber=barber,
        new_date_str=data.date_str,
        new_time_slot=data.time_slot,
        is_client=is_client,
    )

    if barber.telegram_id and bot:
        try:
            text = (
                f"🔄 <b>NAVBAT VAQTI KO'CHIRILDI!</b>\n\n"
                f"👤 <b>Mijoz:</b> {html.escape(a.client_name)} ({html.escape(a.client_phone)})\n"
                f"✂️ <b>Xizmat:</b> {html.escape(a.service_name)}\n"
                f"❌ <b>Eski vaqt:</b> {html.escape(old_date)}, {html.escape(old_time)}\n"
                f"✅ <b>Yangi vaqt:</b> {html.escape(a.date_str)}, {html.escape(a.time_slot)}\n"
            )
            await bot.send_message(chat_id=barber.telegram_id, text=text, parse_mode="HTML")
        except Exception as e:
            print(f"Reschedule bildirishnoma xatolik: {e}")

    return appointment_service.appointment_orm_to_schema(a)


@app.get("/api/appointments/client", response_model=List[Appointment])
async def get_client_appointments(
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    return await appointment_service.list_appointments_for_client(db, int(user["id"]))


@app.patch("/api/appointments/{appointment_id}/cancel")
async def client_cancel_appointment(
    appointment_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    a = await appointment_service.get_appointment_by_id(db, appointment_id)
    if not a:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    is_client = a.client_telegram_id is not None and int(a.client_telegram_id) == int(user["id"])
    if not is_client:
        await get_barber_for_owner(a.barber_id, user, db)

    appointment_service.validate_status_transition(a.status, AppointmentStatus.cancelled.value)
    if is_client:
        starts_at = a.starts_at
        if starts_at.tzinfo is None:
            starts_at = starts_at.replace(tzinfo=timezone.utc)
        now_utc = datetime.now(timezone.utc)
        min_hours = appointment_service.get_cancel_min_hours()
        if (starts_at - now_utc).total_seconds() < min_hours * 3600:
            raise HTTPException(
                status_code=409,
                detail=f"Navbatni kamida {min_hours} soat oldin bekor qilish mumkin",
            )

    a.status = AppointmentStatus.cancelled.value
    await db.commit()
    await db.refresh(a)
    return appointment_service.appointment_orm_to_schema(a)


@app.post("/api/barbers/{barber_id}/reviews")
@limiter.limit("5/minute")
async def add_barber_review(
    request: Request,
    barber_id: str,
    data: ReviewCreate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await barber_service.get_barber_orm(db, barber_id)
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")

    apt = await appointment_service.get_appointment_by_id(db, data.appointment_id)
    if not apt:
        raise HTTPException(status_code=404, detail="Navbat topilmadi")
    if apt.barber_id != barber.id:
        raise HTTPException(status_code=400, detail="Navbat ushbu ustaga tegishli emas")
    if apt.client_telegram_id is None or int(apt.client_telegram_id) != int(user["id"]):
        raise HTTPException(status_code=403, detail="Siz faqat o'z navbatingizga sharh qoldira olasiz")
    if apt.status != AppointmentStatus.completed.value:
        raise HTTPException(status_code=400, detail="Faqat yakunlangan navbat uchun sharh qoldirish mumkin")
    if apt.reviewed:
        raise HTTPException(status_code=400, detail="Ushbu navbat uchun allaqachon sharh qoldirilgan")

    rating_val = max(1, min(5, data.rating))
    new_rev, new_rating, reviews_count = await barber_service.add_review_and_recompute(
        db=db,
        barber=barber,
        author=data.author or user.get("first_name") or "Mijoz",
        rating=rating_val,
        comment=data.comment,
    )

    apt.reviewed = True
    apt.client_rating = rating_val
    apt.client_comment = data.comment
    await db.commit()

    return {
        "success": True,
        "new_rating": new_rating,
        "reviews_count": reviews_count,
        "review": new_rev,
    }


@app.post("/api/barbers", response_model=Barber)
async def register_barber(
    data: BarberCreate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    settings = await admin_service.get_platform_settings(db)
    trial_days = int(settings.get("trial_days", 14))
    return await barber_service.upsert_barber_for_owner(
        db=db, data=data, caller_tg_id=int(user["id"]), trial_days=trial_days
    )


@app.delete("/api/barbers/{barber_id}")
async def delete_barber_account(
    barber_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    await barber_service.delete_barber(db, barber)
    return {"success": True, "message": "Akkaunt muvaffaqiyatli o'chirildi"}


@app.post("/api/barbers/{barber_id}/services", response_model=Service)
async def add_barber_service(
    barber_id: str,
    service: Service,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    return await barber_service.add_service(db, barber, service)


@app.put("/api/barbers/{barber_id}/services/{service_id}", response_model=Service)
async def update_barber_service(
    barber_id: str,
    service_id: str,
    updated_service: Service,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    res = await barber_service.update_service(db, barber, service_id, updated_service)
    if not res:
        raise HTTPException(status_code=404, detail="Xizmat topilmadi")
    return res


@app.delete("/api/barbers/{barber_id}/services/{service_id}")
async def delete_barber_service(
    barber_id: str,
    service_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    await barber_service.delete_service(db, barber, service_id)
    return {"success": True, "message": "Xizmat o'chirildi"}

# ================= TO'LOV VA USTA KARTASINI BOSHQARISH =================

class CardLinkRequest(BaseModel):
    card_number: str
    card_expiry: str
    card_holder: Optional[str] = "USTA"

class CreatePaymentRequest(BaseModel):
    barber_id: str
    purpose: Literal["subscription", "promotion"] = "subscription"
    plan_id: str = "monthly"
    provider: Literal["telegram_stars", "click", "payme"] = "telegram_stars"


@app.post("/api/payments")
async def create_payment(
    data: CreatePaymentRequest,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(data.barber_id, user, db)
    return await payment_service.create_pending_payment(
        db=db,
        barber=barber,
        purpose=data.purpose,
        plan_id=data.plan_id,
        provider=data.provider,
        bot=bot,
    )


@app.get("/api/payments/{payment_id}")
async def get_payment_status(
    payment_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import select

    res = await db.execute(select(PaymentORM).where(PaymentORM.id == payment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="To'lov topilmadi")
    await get_barber_for_owner(payment.barber_id, user, db)
    return {
        "payment_id": payment.id,
        "barber_id": payment.barber_id,
        "provider": payment.provider,
        "purpose": payment.purpose,
        "plan_id": payment.plan_id,
        "amount": payment.amount,
        "status": payment.status,
        "paid_at": payment.paid_at.isoformat() if payment.paid_at else None,
    }


@app.post("/api/payments/webhook/click")
async def click_payment_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Click Prepare/Complete webhook with MD5 signature verification."""
    secret_key = os.getenv("CLICK_SECRET_KEY", "")
    payload = await request.json() if "application/json" in (request.headers.get("content-type") or "") else dict(await request.form())

    click_trans_id = str(payload.get("click_trans_id", ""))
    service_id = str(payload.get("service_id", ""))
    merchant_trans_id = str(payload.get("merchant_trans_id", ""))
    amount = str(payload.get("amount", ""))
    action = str(payload.get("action", ""))
    sign_time = str(payload.get("sign_time", ""))
    sign_string = str(payload.get("sign_string", ""))

    if not payment_service.verify_click_signature(
        click_trans_id, service_id, secret_key, merchant_trans_id, amount, action, sign_time, sign_string
    ):
        raise HTTPException(status_code=403, detail="Invalid Click signature")

    # TODO: Handle Click action=0 (Prepare) vs action=1 (Complete) error codes per official Click docs
    if action == "1":
        await payment_service.mark_payment_paid_and_activate(
            db=db, payment_id=merchant_trans_id, external_id=click_trans_id
        )
    return {"error": 0, "error_note": "Success", "click_trans_id": click_trans_id, "merchant_trans_id": merchant_trans_id}


@app.post("/api/payments/webhook/payme")
async def payme_payment_webhook(
    request: Request,
    authorization: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    """Payme JSON-RPC merchant webhook with Basic auth verification."""
    secret_key = os.getenv("PAYME_SECRET_KEY", "")
    if not payment_service.verify_payme_auth(authorization, secret_key):
        raise HTTPException(status_code=403, detail="Invalid Payme authorization")

    payload = await request.json()
    method = payload.get("method")
    params = payload.get("params") or {}
    rpc_id = payload.get("id")

    # TODO: Implement full Payme JSON-RPC state machine (CheckPerformTransaction, CreateTransaction, PerformTransaction, CancelTransaction)
    if method == "PerformTransaction":
        payment_id = str((params.get("account") or {}).get("payment_id") or params.get("id") or "")
        if payment_id:
            await payment_service.mark_payment_paid_and_activate(
                db=db, payment_id=payment_id, external_id=str(params.get("id") or "")
            )
    return {"jsonrpc": "2.0", "id": rpc_id, "result": {"allow": True}}


@app.post("/api/barbers/{barber_id}/cancel-subscription")
async def cancel_barber_subscription(
    barber_id: str,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    barber.subscription_status = "cancelled"
    await db.commit()
    return {
        "success": True,
        "message": "Obuna bekor qilindi.",
        "status": "cancelled",
    }


class PlatformSettingsUpdate(BaseModel):
    subscription_price: Optional[int] = None
    vip_boost_price: Optional[int] = None
    payment_card: Optional[str] = None
    payment_card_holder: Optional[str] = None
    click_url: Optional[str] = None
    payme_url: Optional[str] = None
    trial_days: Optional[int] = None
    support_telegram: Optional[str] = None
    announcement_active: Optional[bool] = None
    announcement_text: Optional[str] = None
    announcement_type: Optional[str] = None
    maintenance_mode: Optional[bool] = None
    maintenance_message: Optional[str] = None


@app.get("/api/platform/settings")
async def get_platform_settings(db: AsyncSession = Depends(get_db)):
    settings = await admin_service.get_platform_settings(db)
    public_keys = [
        "subscription_price",
        "vip_boost_price",
        "click_url",
        "payme_url",
        "trial_days",
        "support_telegram",
        "announcement_active",
        "announcement_text",
        "announcement_type",
        "maintenance_mode",
        "maintenance_message",
    ]
    return {k: settings[k] for k in public_keys if k in settings}


@app.put("/api/super-admin/platform-settings")
async def update_platform_settings(
    data: PlatformSettingsUpdate,
    user: dict = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    updated = await admin_service.update_platform_settings(
        db, data.model_dump(exclude_unset=True)
    )
    return {"success": True, "settings": updated}


class WorkHoursUpdate(BaseModel):
    start: str = "09:00"
    end: str = "22:00"


class AvatarUpdate(BaseModel):
    avatar_url: str


class SalonPhotoAdd(BaseModel):
    photo_url: str


class BarberProfileUpdate(BaseModel):
    name: Optional[str] = PydanticField(default=None, min_length=1, max_length=120)
    role: Optional[str] = PydanticField(default=None, min_length=1, max_length=120)
    bio: Optional[str] = PydanticField(default=None, max_length=1000)
    phone: Optional[str] = PydanticField(default=None, max_length=32)
    address: Optional[str] = PydanticField(default=None, min_length=1, max_length=255)
    coordinates: Optional[dict] = None


@app.put("/api/barbers/{barber_id}/profile", response_model=Barber)
async def update_barber_profile(
    barber_id: str,
    data: BarberProfileUpdate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """Ustaning shaxsiy profil ma'lumotlarini (ism, bio, telefon, manzil, GPS) yangilash."""
    barber = await get_barber_for_owner(barber_id, user, db)
    if data.name is not None:
        barber.name = data.name.strip()
    if data.role is not None:
        barber.role = data.role.strip()
    if data.bio is not None:
        barber.bio = data.bio.strip()
    if data.phone is not None:
        barber.phone = data.phone.strip()
    if data.address is not None:
        barber.address = data.address.strip()
    if data.coordinates is not None:
        barber.coordinates = data.coordinates
    await db.commit()
    await db.refresh(barber)
    return barber_service.barber_orm_to_schema(barber)


@app.put("/api/barbers/{barber_id}/work-hours")
async def update_work_hours(
    barber_id: str,
    data: WorkHoursUpdate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    barber.work_hours = {"start": data.start, "end": data.end}
    await db.commit()
    return {"success": True, "work_hours": barber.work_hours}


@app.put("/api/barbers/{barber_id}/avatar")
async def update_barber_avatar(
    barber_id: str,
    data: AvatarUpdate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    barber.avatar = data.avatar_url
    await db.commit()
    return {"success": True, "avatar": barber.avatar}


@app.post("/api/barbers/{barber_id}/salon-photos")
async def add_salon_photo(
    barber_id: str,
    data: SalonPhotoAdd,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    photos = list(barber.salon_photos or [])
    photos.insert(0, data.photo_url)
    barber.salon_photos = photos
    await db.commit()
    return {"success": True, "salon_photos": barber.salon_photos}


@app.delete("/api/barbers/{barber_id}/salon-photos")
async def delete_salon_photo(
    barber_id: str,
    photo_url: str = Query(...),
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    barber = await get_barber_for_owner(barber_id, user, db)
    barber.salon_photos = [p for p in (barber.salon_photos or []) if p != photo_url]
    await db.commit()
    return {"success": True, "salon_photos": barber.salon_photos}

# ================= SUPER ADMIN PANEL (PLATFORMA EGASI BOSHQARUVI) =================

class BroadcastPayload(BaseModel):
    target: str = "all" # "all" | "barbers" | "clients"
    title: str = "Muhim yangilik"
    message: str

class SubscriptionManagePayload(BaseModel):
    action: str # "extend_trial_7" | "activate_paid" | "suspend"

class AddSuperAdminPayload(BaseModel):
    telegram_id: str
    name: Optional[str] = "Admin"
    note: Optional[str] = None

@app.get("/api/super-admin/check-access")
async def check_super_admin_access(
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """Foydalanuvchi Super Admin ekanligini token orqali xavfsiz tekshirish"""
    admins = await admin_service.list_super_admins(db)
    return {
        "is_super_admin": is_super_admin_user(user["id"], admins),
        "is_owner": is_owner_user(user["id"]),
    }


@app.get("/api/super-admin/admins")
async def get_super_admins_list(
    user: dict = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    return await admin_service.list_super_admins(db)


@app.post("/api/super-admin/admins")
async def add_super_admin_account(
    data: AddSuperAdminPayload,
    user: dict = Depends(require_owner),
    db: AsyncSession = Depends(get_db),
):
    clean_id = str(data.telegram_id).strip()
    if not clean_id.isdigit():
        raise HTTPException(status_code=400, detail="Telegram ID faqat raqamlardan iborat bo'lishi kerak!")
    admins = await admin_service.list_super_admins(db)
    if any(str(a.get("id")) == clean_id for a in admins):
        raise HTTPException(status_code=400, detail="Ushbu Telegram ID allaqachon super adminlar ro'yxatida mavjud!")
    new_admin, all_admins = await admin_service.add_super_admin(
        db, clean_id, data.name or f"Admin ({clean_id})", data.note or ""
    )
    return {"success": True, "admin": new_admin, "admins": all_admins}


@app.delete("/api/super-admin/admins/{admin_id}")
async def delete_super_admin_account(
    admin_id: str,
    user: dict = Depends(require_owner),
    db: AsyncSession = Depends(get_db),
):
    owner_id = get_owner_id()
    if owner_id and str(admin_id) == owner_id:
        raise HTTPException(status_code=400, detail="Platforma egasini (Bosh adminni) o'chirib bo'lmaydi!")
    new_admins = await admin_service.delete_super_admin(db, admin_id)
    return {"success": True, "admins": new_admins}


@app.get("/api/super-admin/stats")
async def get_super_admin_stats(
    user: dict = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    all_barbers = await barber_service.list_barbers(db, only_verified=False)
    from sqlalchemy import select
    from db.models import AppointmentORM
    res_apts = await db.execute(select(AppointmentORM))
    all_apts = res_apts.scalars().all()

    total_barbers = len(all_barbers)
    total_appointments = len(all_apts)
    unique_clients = set(a.client_phone for a in all_apts if a.client_phone)
    active_clients_count = len(unique_clients)
    total_revenue_volume = sum(a.price for a in all_apts if a.status in ["completed", "accepted"])

    regions_map = {
        "Toshkent shahri": 0,
        "Toshkent viloyati": 0,
        "Samarqand": 0,
        "Farg'ona": 0,
        "Andijon": 0,
        "Namangan": 0,
        "Buxoro": 0,
        "Qashqadaryo": 0,
        "Boshqa viloyatlar": 0,
    }
    for b in all_barbers:
        addr = (b.address or "").lower()
        if "toshkent" in addr and ("sh." in addr or "mavze" in addr or "chilonzor" in addr or "yunusobod" in addr or "mirobod" in addr or "temur" in addr or "shahar" in addr):
            regions_map["Toshkent shahri"] += 1
        elif "toshkent vil" in addr or "chirchiq" in addr or "angren" in addr or "olmaliq" in addr:
            regions_map["Toshkent viloyati"] += 1
        elif "samarqand" in addr:
            regions_map["Samarqand"] += 1
        elif "farg'ona" in addr or "fargona" in addr or "qo'qon" in addr:
            regions_map["Farg'ona"] += 1
        elif "andijon" in addr or "asaka" in addr:
            regions_map["Andijon"] += 1
        elif "namangan" in addr:
            regions_map["Namangan"] += 1
        elif "buxoro" in addr:
            regions_map["Buxoro"] += 1
        elif "qashqadaryo" in addr or "qarshi" in addr:
            regions_map["Qashqadaryo"] += 1
        else:
            regions_map["Toshkent shahri"] += 1

    expiring_trial_barbers = []
    active_paid_barbers = []
    suspended_barbers = []
    active_trial_barbers = []

    for b in all_barbers:
        b_info = {
            "id": b.id,
            "name": b.name,
            "phone": b.phone or "",
            "address": b.address,
            "trial_days_left": b.trial_days_left,
            "subscription_status": b.subscription_status,
            "reviews_count": b.reviews_count,
            "rating": b.rating,
        }
        if b.subscription_status == "active":
            active_paid_barbers.append(b_info)
        elif b.subscription_status == "expired":
            suspended_barbers.append(b_info)
        elif b.trial_days_left <= 3:
            expiring_trial_barbers.append(b_info)
        else:
            active_trial_barbers.append(b_info)

    return {
        "total_barbers": total_barbers,
        "total_appointments": total_appointments,
        "active_clients_count": active_clients_count,
        "total_revenue_volume": total_revenue_volume,
        "regions_breakdown": [{"region": k, "count": v} for k, v in regions_map.items() if v > 0],
        "billing": {
            "trial_expiring_count": len(expiring_trial_barbers),
            "trial_expiring": expiring_trial_barbers,
            "active_paid_count": len(active_paid_barbers),
            "active_paid": active_paid_barbers,
            "suspended_count": len(suspended_barbers),
            "suspended": suspended_barbers,
            "active_trial_count": len(active_trial_barbers),
            "all_barbers": [b.model_dump() for b in all_barbers],
        },
    }


@app.post("/api/super-admin/barbers/{barber_id}/subscription")
async def manage_barber_subscription(
    barber_id: str,
    data: SubscriptionManagePayload,
    user: dict = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    barber = await barber_service.get_barber_orm(db, barber_id)
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")

    if data.action == "extend_trial_7":
        barber.trial_days_left = (barber.trial_days_left or 0) + 7
        barber.subscription_status = "trial"
    elif data.action == "activate_paid":
        from datetime import timedelta
        now_utc = datetime.now(timezone.utc)
        barber.subscription_status = "active"
        barber.is_trial = False
        barber.subscription_ends_at = (now_utc + timedelta(days=30)).isoformat()
        db.add(
            PaymentORM(
                id=f"grant-{uuid.uuid4().hex[:10]}",
                barber_id=barber.id,
                provider="super_admin_grant",
                purpose="subscription",
                plan_id="monthly",
                amount=0,
                status="paid",
                external_id=f"admin:{user['id']}",
                paid_at=now_utc,
            )
        )
    elif data.action == "suspend":
        barber.subscription_status = "expired"
        barber.trial_days_left = 0
    elif data.action in ("toggle_vip", "toggle_promoted"):
        from datetime import timedelta
        now_utc = datetime.now(timezone.utc)
        barber.is_promoted = not barber.is_promoted
        barber.promoted_until = (now_utc + timedelta(days=7)).isoformat() if barber.is_promoted else None
    elif data.action == "toggle_verified":
        barber.is_verified = not barber.is_verified

    await db.commit()
    return {
        "success": True,
        "barber_id": barber.id,
        "trial_days_left": barber.trial_days_left,
        "subscription_status": barber.subscription_status,
        "is_promoted": barber.is_promoted,
        "promoted_until": barber.promoted_until,
        "is_verified": barber.is_verified,
    }


@app.post("/telegram/webhook")
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: Optional[str] = Header(default=None),
):
    expected_secret = os.getenv("WEBHOOK_SECRET", "")
    if not expected_secret or not x_telegram_bot_api_secret_token:
        raise HTTPException(status_code=403, detail="Invalid webhook secret")
    if not hmac.compare_digest(x_telegram_bot_api_secret_token, expected_secret):
        raise HTTPException(status_code=403, detail="Invalid webhook secret")

    if not bot:
        return {"ok": False, "detail": "Bot not configured"}

    from aiogram.types import Update

    payload = await request.json()
    update = Update.model_validate(payload)
    await dp.feed_update(bot, update)
    return {"ok": True}


@app.post("/api/super-admin/broadcast")
async def send_broadcast(
    data: BroadcastPayload,
    user: dict = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    recipients = await admin_service.get_broadcast_recipients(db, data.target)

    formatted_text = (
        f"📢 <b>{html.escape(data.title)}</b>\n\n"
        f"{html.escape(data.message)}\n\n"
        f"💈 <i>Hurmat bilan, BarberHub platformasi ma'muriyati</i>"
    )

    sent_count = 0
    failed_count = 0
    if bot:
        for idx, chat_id in enumerate(recipients):
            try:
                await bot.send_message(
                    chat_id=chat_id,
                    text=formatted_text,
                    parse_mode="HTML",
                )
                sent_count += 1
            except Exception as err:
                failed_count += 1
                err_msg = str(err).lower()
                if "forbidden" in err_msg or "blocked" in err_msg or "deactivated" in err_msg:
                    await admin_service.deactivate_bot_user(db, chat_id)
                print(f"Broadcast xatosi ({chat_id}): {err}")
            if idx + 1 < len(recipients):
                await asyncio.sleep(0.04)  # ~25 msg/s Telegram rate limit
    else:
        failed_count = len(recipients)

    return {
        "success": True,
        "target": data.target,
        "recipients_count": len(recipients),
        "sent_count": sent_count,
        "failed_count": failed_count,
        "message": f"{sent_count} ta foydalanuvchiga yuborildi, {failed_count} ta xato.",
    }

# ================= 🤖 AI SARTAROSH MASLAHATCHISI (AI HAIRSTYLE ADVISOR) =================

class HairstyleAdvisorRequest(BaseModel):
    image_base64: Optional[str] = None
    face_shape_hint: Optional[str] = None
    client_notes: Optional[str] = None
    user_lat: Optional[float] = None
    user_lng: Optional[float] = None

HAIRSTYLE_KNOWLEDGE_BASE = {
    "oval": {
        "face_shape": "Oval",
        "face_shape_uz": "Oval (Ideal klassik shakl)",
        "features_uz": [
            "Yuz uzunligi kengligidan biroz kattaroq (ideal proporsiya)",
            "Simmetrik, yumshoq burchakli peshona va jag'",
            "Har qanday zamonaviy va klassik soch turmagiga tabiiy mos keladi"
        ],
        "analysis_summary": "Sizning yuz tuzilishingiz - Oval! Sartaroshlik olamida bu eng mukammal va universal shakl hisoblanadi. Sizga ham klassik, ham eng zamonaviy avant-garde turmaklar juda yarashadi.",
        "hairstyles": [
            {
                "id": "hs-crop-fade",
                "name": "Textured Crop Fade",
                "uz_name": "Teksturali Crop & Fade",
                "tag": "⭐ Eng zamonaviy trend",
                "image_url": "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&q=80&w=700",
                "description": "Peshonaga tushuvchi yengil teksturali chekka va yon tomonlarda silliq o'tuvchi teri (skin/drop) fade.",
                "why_fit": "Oval yuzning tabiiy simmetriyasini ta'kidlaydi va yuzga yosh, dadil hamda toza ko'rinish beradi.",
                "styling_tip": "Sochni sochiq bilan quritgach, kaftingizda ozgina matoviy pasta (matte clay) surtib, barmoqlaringiz bilan oldinga tartibsiz shakl bering.",
                "recommended_product": "Matte Clay yoki Texturizing Dust",
                "matching_service": "Soch kesish va fason berish"
            },
            {
                "id": "hs-modern-quiff",
                "name": "Modern Quiff & Mid Fade",
                "uz_name": "Zamonaviy Quiff & O'rta Fade",
                "tag": "🔥 Elegant & Erkakcha",
                "image_url": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=700",
                "description": "Tepa qismi yuqoriga va orqaga hajmli ko'tarilgan, chakkalar toza olingan uslub.",
                "why_fit": "Yuzingizga qo'shimcha dinamika va vizual balandlik baxsh etib, bo'yingizni qomat bilan chiroyli ko'rsatadi.",
                "styling_tip": "Fen va yumaloq cho'tka yordamida soch ildizidan ko'tarib quritiladi, so'ng suvli pomada bilan fiksatsiya qilinadi.",
                "recommended_product": "Medium Hold Pomade + Fen",
                "matching_service": "Soch kesish va turmaklash"
            },
            {
                "id": "hs-side-part",
                "name": "Side Part Classic",
                "uz_name": "Klassik Ajratmali Turmak (Gentleman)",
                "tag": "💼 Biznes & Klassika",
                "image_url": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=700",
                "description": "Yon tomondan tekis chiziq bilan ajratilgan, jiddiy va rasmiy uchrashuvlar uchun ideal soch.",
                "why_fit": "Oval yuzingizga aristokratik va tartibli biznesman qiyofasini beradi.",
                "styling_tip": "Taroq va yengil soch kremi bilan 1 daqiqada oson tarab qo'yiladi.",
                "recommended_product": "Klassik soch kremi yoki bryolintin",
                "matching_service": "Klassik soch kesish"
            }
        ]
    },
    "round": {
        "face_shape": "Dumaloq",
        "face_shape_uz": "Dumaloq (Round / Yumshoq chiziqlar)",
        "features_uz": [
            "Yuzning eni va bo'yi deyarli teng proporsiyada",
            "Yonoq suyaklari to'la va yumshoq konturli",
            "Jag' burchaklari yumaloq va o'tmas"
        ],
        "analysis_summary": "Sizning yuz tuzilishingiz - Dumaloq! Asosiy stilistik vazifa: tepaga hajm berib va yon tomonlarni maksimal qisqartirib, yuzni vizual uzunroq hamda ingichkaroq qilib ko'rsatish.",
        "hairstyles": [
            {
                "id": "hs-high-pompadour",
                "name": "High Fade Pompadour",
                "uz_name": "Baland Fade Pompadur",
                "tag": "🚀 Yuzni vizual cho'zuvchi",
                "image_url": "https://images.unsplash.com/photo-1520338661084-680395057c93?auto=format&fit=crop&q=80&w=700",
                "description": "Tepasi baland qilib ko'tarilgan, yonlari nolgacha olingan mashhur Gollivud turmagi.",
                "why_fit": "Tepadagi vertikal hajm dumaloq yuzni vizual 15-20% ga uzunroq va qirrali ko'rsatadi.",
                "styling_tip": "Fenni pastdan yuqoriga yo'naltirib quritish, kuchli loy (clay) bilan fiksatsiya qilish.",
                "recommended_product": "Kuchli fiksatsiyali Clay",
                "matching_service": "Fade & Pompadour kesish"
            },
            {
                "id": "hs-textured-spiky",
                "name": "Textured Spiky with Drop Fade",
                "uz_name": "Cho'qqisimon Spiky Fade",
                "tag": "⚡ O'tkir burchakli dinamika",
                "image_url": "https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&q=80&w=700",
                "description": "O'tkir qirrali tepa qism va quloq orqasiga kavisli tushuvchi drop fade.",
                "why_fit": "Dumaloq yuzdagi yumshoqlikni yo'qotib, erkakcha o'tkir burchaklar va xarakter bag'ishlaydi.",
                "styling_tip": "Kukundan (styling powder) soch ildiziga sepib, qo'l bilan cho'qqi shaklida ko'tarish.",
                "recommended_product": "Styling Powder (Matoviy kukun)",
                "matching_service": "Zamonaviy Spiky kesish"
            },
            {
                "id": "hs-undercut-slick",
                "name": "Undercut Slicked Back",
                "uz_name": "Anderkat & Orqaga Tarash",
                "tag": "🕶️ Erkakcha xarizma",
                "image_url": "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=700",
                "description": "Yon tomonlar aniq chegara bilan kesilgan, uzun tepa qism ravon orqaga taralgan.",
                "why_fit": "Yon tomondagi ortiqcha hajmni butunlay olib tashlab, yonoqlarni ingichka ko'rsatadi.",
                "styling_tip": "Nam sochlarga pomada surib, orqaga qarab zich taroq bilan taraladi.",
                "recommended_product": "High Shine Pomade",
                "matching_service": "Undercut soch turmagi"
            }
        ]
    },
    "square": {
        "face_shape": "Kvadrat",
        "face_shape_uz": "Kvadrat (Square / Kuchli jag' chiziqlari)",
        "features_uz": [
            "Keng peshona va qat'iy to'rtburchak jag' suyagi",
            "Aniq ifodalangan yuz qirralari",
            "Kuchli erkaklik xarakteri va qat'iyat"
        ],
        "analysis_summary": "Sizning yuz tuzilishingiz - Kvadrat! Bu erkaklar uchun eng xarakterli va dadil yuz shakli. Sizning tabiiy qat'iy jag' suyagingizni to'g'ri ko'rsatadigan qisqa yoki teksturali turmaklar eng yaxshi natija beradi.",
        "hairstyles": [
            {
                "id": "hs-buzz-fade",
                "name": "Buzz Cut Fade",
                "uz_name": "Harbiy Buzz Cut & Skin Fade",
                "tag": "💪 Maksimal erkaklik",
                "image_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=700",
                "description": "Minimalistik kalta soch, chakkalari nolgacha tozalangan o'tkir chiziqli fason.",
                "why_fit": "Kvadrat yuzning kuchli jag' chizig'ini yashirmay, uning erkakcha jozibasini 100% ochib beradi.",
                "styling_tip": "Deyarli hech qanday fen yoki fiksator talab qilmaydi. Doim toza va yangi ko'rinadi.",
                "recommended_product": "Soch va bosh terisi yog'i",
                "matching_service": "Skin Fade & Buzz Cut"
            },
            {
                "id": "hs-french-crop",
                "name": "Messy French Crop",
                "uz_name": "Yevropacha French Crop",
                "tag": "🎯 Shahar uslubi",
                "image_url": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=700",
                "description": "Oldinga tushgan qisqa to'g'ri chekka va pastki yumshoq low fade.",
                "why_fit": "Kvadrat yuzning peshona burchaklarini yumshatib, zamonaviy estetik muvozanat hosil qiladi.",
                "styling_tip": "Biroz pasta surib, sochni oldinga taroqsiz tartibsiz tarash.",
                "recommended_product": "Matte Paste",
                "matching_service": "French Crop va soch yuvish"
            },
            {
                "id": "hs-side-swept",
                "name": "Side Swept with Taper Fade",
                "uz_name": "Yon Tomonga To'lqinsimon Tarash",
                "tag": "🌊 Tabiiy erkinlik",
                "image_url": "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=700",
                "description": "Tepa qismi o'rtacha uzunlikda, bir tomonga tabiiy to'lqin bilan erkin tashlangan.",
                "why_fit": "Kvadrat yuzga nozik joziba va dinamik yengillik bag'ishlaydi.",
                "styling_tip": "Tuzli sprey (sea salt spray) sepib, tabiiy shamolda quritish kifoya.",
                "recommended_product": "Sea Salt Spray",
                "matching_service": "Kreativ turmaklash"
            }
        ]
    },
    "oblong": {
        "face_shape": "Cho'zinchoq",
        "face_shape_uz": "Cho'zinchoq / Uzunchoq (Oblong)",
        "features_uz": [
            "Yuz uzunligi sezilarli darajada kengligidan katta",
            "Baland peshona yoki uzunroq iyak",
            "Yon tomonlarda kenglik yetishmovchiligi"
        ],
        "analysis_summary": "Sizning yuz tuzilishingiz - Cho'zinchoq (Oblong)! Asosiy maqsad: tepaga ortiqcha balandlik bermasdan, yon tomonlarni to'laroq saqlash va peshonani yengil chekka bilan muvozanatlash.",
        "hairstyles": [
            {
                "id": "hs-scissor-flow",
                "name": "Classic Scissor Cut with Side Flow",
                "uz_name": "Qaychida Klassik O'rtacha Soch",
                "tag": "✂️ To'la proporsiya",
                "image_url": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=700",
                "description": "Mashinasiz, faqat qaychida qilingan, yon tomonlari o'rtacha hajmda saqlangan turmak.",
                "why_fit": "Yon tomonlarga hajm berib, cho'zinchoq yuzni vizual kengaytiradi va qisqaroq ko'rsatadi.",
                "styling_tip": "Yengil konditsioner yoki mousse yordamida sochning tabiiy to'lqinini saqlang.",
                "recommended_product": "Styling Cream",
                "matching_service": "Qaychida soch kesish"
            },
            {
                "id": "hs-fringe-caesar",
                "name": "Fringe with Taper",
                "uz_name": "Peshonali Fringe & Taper",
                "tag": "✨ Peshonani qisqartiruvchi",
                "image_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=700",
                "description": "Peshonani 50-70% qoplab turuvchi zamonaviy chekka.",
                "why_fit": "Baland peshonani yopib, yuz uzunligini optimal darajaga tushiradi.",
                "styling_tip": "Oldinga qarab fen bilan quritib, matoviy vosk bilan tekislang.",
                "recommended_product": "Light Matte Paste",
                "matching_service": "Fringe soch turmagi"
            },
            {
                "id": "hs-low-taper",
                "name": "Low Taper with Waves",
                "uz_name": "Past Taper & To'lqinlar",
                "tag": "🌊 Tabiiy muvozanat",
                "image_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=700",
                "description": "Faqat bo'yin va chakkalarni tozalovchi, quloq ustini ochiq qoldirmaydigan nozik taper.",
                "why_fit": "Yuzni ortiqcha cho'zmaydi va tabiiy nisbatlarni saqlab qoladi.",
                "styling_tip": "Krem surib, barmoqlar bilan tekislash.",
                "recommended_product": "Curl or Wave Cream",
                "matching_service": "Taper Fade xizmati"
            }
        ]
    }
}

def get_matching_barbers_for_style(all_barbers: list, service_name: str, count: int = 3):
    """Katalogdan ushbu turmakni yuqori mahoratda qila oladigan ustalarni topish"""
    candidates = []
    for b in all_barbers:
        if not getattr(b, "is_working_today", True):
            continue
        matching_service = None
        for s in (b.services or []):
            if any(term in s.name.lower() for term in ["soch", "fade", "crop", "pompadour", "kesish", "turmak"]):
                matching_service = s
                break
        price = matching_service.price if matching_service else b.starting_price
        candidates.append({
            "id": b.id,
            "name": b.name,
            "role": b.role,
            "rating": b.rating,
            "reviews_count": b.reviews_count,
            "distance": b.distance,
            "price": price,
            "avatar": b.avatar,
            "address": b.address,
            "service_name": matching_service.name if matching_service else service_name
        })
    candidates.sort(key=lambda x: float(x["rating"]) if x["rating"] is not None else -1.0, reverse=True)
    return candidates[:count]

@app.post("/api/ai/hairstyle-advisor")
@limiter.limit("10/minute")
async def ai_hairstyle_advisor(
    request: Request,
    data: HairstyleAdvisorRequest,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Sartarosh soch turmagi maslahatchisi:
    - Agar manual `face_shape_hint` berilsa, tanlangan yuz shakli bo'yicha tavsiya beradi (AI emas).
    - Aks holda GEMINI_API_KEY + GEMINI_MODEL orqali Gemini Flash'ga async so'rov yuboradi.
    - Kalit yo'q bo'lsa yoki AI xizmati ishlamasa 503 qaytaradi. Rasm saqlanmaydi va loglanmaydi.
    """
    import httpx

    face_shape = None
    ai_mode = None

    if data.face_shape_hint and data.face_shape_hint.lower() in HAIRSTYLE_KNOWLEDGE_BASE:
        face_shape = data.face_shape_hint.lower()
        ai_mode = "Suggestions for the shape you selected"
    else:
        gemini_api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not gemini_api_key:
            raise HTTPException(
                status_code=503,
                detail="AI tahlil xizmati sozlanmagan (GEMINI_API_KEY yo'q)",
            )
        if not data.image_base64:
            raise HTTPException(status_code=400, detail="Rasm yuborilmadi")

        raw_b64 = data.image_base64
        mime_type = "image/jpeg"
        if "data:" in raw_b64 and ";base64," in raw_b64:
            prefix, raw_b64 = raw_b64.split(";base64,", 1)
            mime_type = prefix.replace("data:", "")

        gemini_model = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash").strip()
        gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent"
        prompt = (
            "Sen erkaklar sartaroshi va stilistisan. Rasmda erkak kishi yuzi aks etgan. "
            "Uning yuz shaklini quyidagilardan biri deb aniqla: 'oval', 'round', 'square', yoki 'oblong'. "
            "Faqat quyidagi JSON formatida javob ber: {\"face_shape\": \"oval\", \"notes\": \"...\"}"
        )
        req_body = {
            "contents": [{
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": mime_type, "data": raw_b64}},
                ]
            }],
            "generationConfig": {"responseMimeType": "application/json"},
        }

        last_err = None
        async with httpx.AsyncClient(timeout=15.0) as client:
            for _attempt in range(2):
                try:
                    resp = await client.post(
                        gemini_url,
                        headers={"Content-Type": "application/json", "x-goog-api-key": gemini_api_key},
                        json=req_body,
                    )
                    resp.raise_for_status()
                    resp_data = resp.json()
                    text_out = resp_data["candidates"][0]["content"]["parts"][0]["text"]
                    json_match = re.search(r"\{.*?\}", text_out, re.DOTALL)
                    if not json_match:
                        raise ValueError("Gemini JSON javob qaytarmadi")
                    parsed = json.loads(json_match.group(0))
                    cand_shape = str(parsed.get("face_shape", "")).lower().strip()
                    if cand_shape not in HAIRSTYLE_KNOWLEDGE_BASE:
                        raise ValueError("Noto'g'ri face_shape qiymati")
                    face_shape = cand_shape
                    ai_mode = f"Google Gemini ({gemini_model})"
                    break
                except Exception as exc:
                    last_err = exc

        if not face_shape:
            print(f"[GEMINI AI] Xatolik: {last_err}")
            raise HTTPException(
                status_code=503,
                detail="AI tahlil xizmati vaqtincha ishlamayapti",
            )

    knowledge = HAIRSTYLE_KNOWLEDGE_BASE[face_shape]

    all_barbers = await barber_service.list_barbers(db)
    hairstyles_with_barbers = []
    for hs in knowledge["hairstyles"]:
        matching_barbers = get_matching_barbers_for_style(all_barbers, hs["matching_service"], count=3)
        hs_copy = dict(hs)
        hs_copy["matching_barbers"] = matching_barbers
        hairstyles_with_barbers.append(hs_copy)

    return {
        "success": True,
        "face_shape": knowledge["face_shape"],
        "face_shape_uz": knowledge["face_shape_uz"],
        "analysis_summary": knowledge["analysis_summary"],
        "features_uz": knowledge["features_uz"],
        "hairstyles": hairstyles_with_barbers,
        "ai_powered_by": ai_mode,
        "mode": "manual_shape_selection" if data.face_shape_hint else "ai_vision",
    }


class UserLanguageUpdate(BaseModel):
    lang: Literal["uz", "ru", "en"]
    telegram_id: Optional[Union[str, int]] = None


@app.post("/api/user/language")
async def update_user_language_api(
    data: UserLanguageUpdate,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    """Foydalanuvchi ilovada tilni o'zgartirganda DB va bot bilan sinxronlash"""
    try:
        from bot import bot, WEBAPP_URL
        user_id = int(user["id"])
        await user_service.upsert_bot_user(db, user_id=user_id, lang=data.lang)
        if bot:
            try:
                from aiogram.types import MenuButtonWebApp, WebAppInfo
                btn_title = "✂️ BarberHub" if data.lang == "uz" else "✂️ Открыть BarberHub" if data.lang == "ru" else "✂️ Open BarberHub"
                await bot.set_chat_menu_button(
                    chat_id=user_id,
                    menu_button=MenuButtonWebApp(
                        text=btn_title,
                        web_app=WebAppInfo(url=f"{WEBAPP_URL}?lang={data.lang}")
                    )
                )
            except Exception:
                pass
        return {"success": True, "lang": data.lang}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.get("/api/user/language")
async def get_my_language_api(
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    return {"lang": await user_service.get_user_language(db, int(user["id"]))}


@app.get("/api/user/language/{user_id}")
async def get_user_language_api(
    user_id: int,
    user: dict = Depends(current_user),
    db: AsyncSession = Depends(get_db),
):
    admins = await admin_service.list_super_admins(db)
    if int(user["id"]) != int(user_id) and not is_super_admin_user(user["id"], admins):
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    return {"lang": await user_service.get_user_language(db, user_id)}
