import asyncio
import os
import uuid
from datetime import date, datetime, time, timedelta, timezone
from typing import Optional
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession

from database import Appointment, AppointmentCreate, AppointmentStatus
from db.models import AppointmentORM, BarberORM, ServiceORM

UZ_DAY_KEYS = ["Dush", "Sesh", "Chor", "Pay", "Juma", "Shan", "Yak"]
ACTIVE_CONFLICT_STATUSES = ("pending", "accepted", "in_progress")

VALID_STATUS_TRANSITIONS = {
    "pending": {"accepted", "cancelled"},
    "accepted": {"in_progress", "cancelled", "no_show"},
    "in_progress": {"completed"},
    "completed": set(),
    "cancelled": set(),
    "no_show": set(),
}


def get_app_tz() -> ZoneInfo:
    return ZoneInfo(os.getenv("APP_TZ", "Asia/Tashkent"))


def get_slot_step_min() -> int:
    return max(5, int(os.getenv("SLOT_STEP_MIN", "15")))


def get_min_lead_min() -> int:
    return max(0, int(os.getenv("MIN_LEAD_MIN", "15")))


def get_cancel_min_hours() -> int:
    return max(0, int(os.getenv("CANCEL_MIN_HOURS", "2")))


def parse_hhmm(hhmm: str, default: tuple[int, int] = (9, 0)) -> tuple[int, int]:
    try:
        parts = hhmm.strip().split(":")
        return int(parts[0]), int(parts[1])
    except Exception:
        return default


def parse_date_yyyy_mm_dd(date_str: str) -> date:
    try:
        return datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Noto'g'ri sana formati (YYYY-MM-DD kerak)")


def compute_starts_ends_utc(date_str: str, time_slot: str, duration_minutes: int = 45) -> tuple[datetime, datetime]:
    tz = get_app_tz()
    target_date = parse_date_yyyy_mm_dd(date_str)
    h, m = parse_hhmm(time_slot)
    local_dt = datetime.combine(target_date, time(h, m), tzinfo=tz)
    starts_at = local_dt.astimezone(timezone.utc)
    ends_at = starts_at + timedelta(minutes=max(5, duration_minutes))
    return starts_at, ends_at


def is_barber_day_off(barber: BarberORM, target_date: date, now_local: datetime) -> bool:
    if target_date == now_local.date() and not barber.is_working_today:
        return True
    uz_key = UZ_DAY_KEYS[target_date.weekday()]
    return uz_key in (barber.days_off or [])


def _normalize_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def appointment_orm_to_schema(a: AppointmentORM, override_price: Optional[int] = None) -> Appointment:
    return Appointment(
        id=a.id,
        barber_id=a.barber_id,
        barber_name=a.barber_name,
        barber_avatar=a.barber_avatar,
        service_name=a.service_name,
        price=override_price if override_price is not None else a.price,
        client_name=a.client_name,
        client_phone=a.client_phone,
        client_telegram_id=a.client_telegram_id,
        date_str=a.date_str,
        time_slot=a.time_slot,
        status=AppointmentStatus(a.status),
        reviewed=a.reviewed,
        client_rating=a.client_rating,
        client_comment=a.client_comment,
        reminder_sent=a.reminder_sent,
        sms_sent=a.sms_sent,
        created_at=a.created_at.strftime("%Y-%m-%d %H:%M") if a.created_at else "",
        is_multi_person=a.is_multi_person,
        multi_person_details=a.multi_person_details,
        queue_status=a.queue_status,
        estimated_wait_minutes=a.estimated_wait_minutes,
        group_id=a.group_id,
    )


async def compute_availability(
    db: AsyncSession,
    barber: BarberORM,
    date_str: str,
    service: ServiceORM,
    companion_service: Optional[ServiceORM] = None,
    now_utc: Optional[datetime] = None,
) -> list[dict]:
    tz = get_app_tz()
    target_date = parse_date_yyyy_mm_dd(date_str)
    now_utc = now_utc or datetime.now(timezone.utc)
    now_local = now_utc.astimezone(tz)
    step_min = get_slot_step_min()
    min_lead_min = get_min_lead_min()

    total_duration = service.duration_minutes + (companion_service.duration_minutes if companion_service else 0)
    wh = barber.work_hours or {"start": "09:00", "end": "22:00"}
    ws_h, ws_m = parse_hhmm(wh.get("start", "09:00"), (9, 0))
    we_h, we_m = parse_hhmm(wh.get("end", "22:00"), (22, 0))
    work_start_local = datetime.combine(target_date, time(ws_h, ws_m), tzinfo=tz)
    work_end_local = datetime.combine(target_date, time(we_h, we_m), tzinfo=tz)

    bt = barber.break_time or {}
    break_enabled = bt.get("enabled", True) and bt.get("start") and bt.get("end")
    break_start_local = None
    break_end_local = None
    if break_enabled:
        bs_h, bs_m = parse_hhmm(bt["start"], (13, 0))
        be_h, be_m = parse_hhmm(bt["end"], (14, 0))
        break_start_local = datetime.combine(target_date, time(bs_h, bs_m), tzinfo=tz)
        break_end_local = datetime.combine(target_date, time(be_h, be_m), tzinfo=tz)

    work_start_utc = work_start_local.astimezone(timezone.utc)
    work_end_utc = work_end_local.astimezone(timezone.utc)

    res = await db.execute(
        select(AppointmentORM).where(
            AppointmentORM.barber_id == barber.id,
            AppointmentORM.status.in_(ACTIVE_CONFLICT_STATUSES),
            AppointmentORM.starts_at < work_end_utc,
            AppointmentORM.ends_at > work_start_utc,
        )
    )
    active_apts = res.scalars().all()
    day_off = is_barber_day_off(barber, target_date, now_local)
    lead_cutoff_utc = now_utc + timedelta(minutes=min_lead_min)

    slots: list[dict] = []
    cursor = work_start_local
    while cursor + timedelta(minutes=total_duration) <= work_end_local:
        slot_end_local = cursor + timedelta(minutes=total_duration)
        slot_start_utc = cursor.astimezone(timezone.utc)
        slot_end_utc = slot_end_local.astimezone(timezone.utc)

        if day_off:
            status = "day_off"
        elif slot_start_utc < lead_cutoff_utc:
            status = "past"
        elif break_enabled and cursor < break_end_local and slot_end_local > break_start_local:
            status = "break"
        elif any(
            slot_start_utc < _normalize_utc(a.ends_at) and slot_end_utc > _normalize_utc(a.starts_at)
            for a in active_apts
        ):
            status = "booked"
        else:
            status = "available"

        slots.append({"time": cursor.strftime("%H:%M"), "status": status})
        cursor += timedelta(minutes=step_min)

    return slots


def _validate_slot_rules(
    barber: BarberORM,
    date_str: str,
    time_slot: str,
    total_duration: int,
    now_utc: datetime,
) -> tuple[datetime, datetime]:
    tz = get_app_tz()
    target_date = parse_date_yyyy_mm_dd(date_str)
    now_local = now_utc.astimezone(tz)
    min_lead_min = get_min_lead_min()

    if is_barber_day_off(barber, target_date, now_local):
        raise HTTPException(status_code=400, detail="Tanlangan kun dam olish kuni")

    starts_at_utc, total_ends_at_utc = compute_starts_ends_utc(date_str, time_slot, total_duration)
    starts_at_local = starts_at_utc.astimezone(tz)
    ends_at_local = total_ends_at_utc.astimezone(tz)

    if starts_at_utc < now_utc + timedelta(minutes=min_lead_min):
        raise HTTPException(status_code=400, detail="O'tib ketgan yoki juda yaqin vaqtga yozilib bo'lmaydi")

    wh = barber.work_hours or {"start": "09:00", "end": "22:00"}
    ws_h, ws_m = parse_hhmm(wh.get("start", "09:00"), (9, 0))
    we_h, we_m = parse_hhmm(wh.get("end", "22:00"), (22, 0))
    work_start_local = datetime.combine(target_date, time(ws_h, ws_m), tzinfo=tz)
    work_end_local = datetime.combine(target_date, time(we_h, we_m), tzinfo=tz)

    if starts_at_local < work_start_local or ends_at_local > work_end_local:
        raise HTTPException(status_code=400, detail="Tanlangan vaqt ustaning ish vaqtidan tashqarida")

    bt = barber.break_time or {}
    if bt.get("enabled", True) and bt.get("start") and bt.get("end"):
        bs_h, bs_m = parse_hhmm(bt["start"], (13, 0))
        be_h, be_m = parse_hhmm(bt["end"], (14, 0))
        break_start_local = datetime.combine(target_date, time(bs_h, bs_m), tzinfo=tz)
        break_end_local = datetime.combine(target_date, time(be_h, be_m), tzinfo=tz)
        if starts_at_local < break_end_local and ends_at_local > break_start_local:
            raise HTTPException(status_code=409, detail="Tanlangan vaqt tushlik / tanaffus vaqtiga to'g'ri keladi")

    return starts_at_utc, total_ends_at_utc


async def _acquire_barber_lock(db: AsyncSession, barber_id: str) -> None:
    dialect = db.bind.dialect.name if db.bind else "sqlite"
    if dialect == "postgresql":
        await db.execute(select(BarberORM).where(BarberORM.id == barber_id).with_for_update())
    else:
        for attempt in range(10):
            try:
                if db.in_transaction():
                    await db.rollback()
                await db.execute(text("BEGIN IMMEDIATE"))
                return
            except OperationalError:
                if attempt == 9:
                    raise
                await asyncio.sleep(0.05)


async def create_appointment_atomic(
    db: AsyncSession,
    barber_id: str,
    service_id: str,
    data: AppointmentCreate,
    client_telegram_id: int,
    now_utc: Optional[datetime] = None,
) -> tuple[AppointmentORM, int, BarberORM]:
    now_utc = now_utc or datetime.now(timezone.utc)
    await _acquire_barber_lock(db, barber_id)

    barber_res = await db.execute(select(BarberORM).where(BarberORM.id == barber_id))
    barber = barber_res.scalar_one_or_none()
    if not barber:
        await db.rollback()
        raise HTTPException(status_code=404, detail="Usta topilmadi")

    svc_res = await db.execute(
        select(ServiceORM).where(ServiceORM.id == service_id, ServiceORM.barber_id == barber.id)
    )
    service = svc_res.scalar_one_or_none()
    if not service:
        await db.rollback()
        raise HTTPException(status_code=404, detail="Xizmat topilmadi")

    companion_service: Optional[ServiceORM] = None
    if data.is_multi_person:
        comp_id = (data.multi_person_details or {}).get("companion_service_id")
        if comp_id:
            comp_res = await db.execute(
                select(ServiceORM).where(ServiceORM.id == comp_id, ServiceORM.barber_id == barber.id)
            )
            companion_service = comp_res.scalar_one_or_none()
        if companion_service is None:
            companion_service = service

    primary_dur = service.duration_minutes or 35
    companion_dur = (companion_service.duration_minutes or 35) if companion_service else 0
    total_dur = primary_dur + companion_dur

    starts_at_utc, total_ends_at_utc = _validate_slot_rules(
        barber, data.date_str, data.time_slot, total_dur, now_utc
    )

    conflict_res = await db.execute(
        select(AppointmentORM.id).where(
            AppointmentORM.barber_id == barber.id,
            AppointmentORM.status.in_(ACTIVE_CONFLICT_STATUSES),
            AppointmentORM.starts_at < total_ends_at_utc,
            AppointmentORM.ends_at > starts_at_utc,
        )
    )
    if conflict_res.first():
        await db.rollback()
        raise HTTPException(status_code=409, detail="Bu vaqt allaqachon band qilingan")

    primary_ends_at_utc = starts_at_utc + timedelta(minutes=primary_dur)
    group_id = f"grp-{uuid.uuid4().hex[:8]}" if data.is_multi_person else None

    clean_multi = None
    total_price = service.price
    if data.is_multi_person and companion_service is not None:
        total_price = service.price + companion_service.price
        tz = get_app_tz()
        second_slot_str = primary_ends_at_utc.astimezone(tz).strftime("%H:%M")
        raw_multi = dict(data.multi_person_details or {})
        raw_multi["second_slot"] = second_slot_str
        raw_multi["second_price"] = companion_service.price
        raw_multi["companion_service_id"] = companion_service.id
        clean_multi = raw_multi

    primary_apt = AppointmentORM(
        id=f"apt-{uuid.uuid4().hex[:8]}",
        barber_id=barber.id,
        barber_name=barber.name,
        barber_avatar=barber.avatar,
        service_name=service.name,
        price=service.price,
        client_name=data.client_name,
        client_phone=data.client_phone,
        client_telegram_id=int(client_telegram_id),
        date_str=data.date_str,
        time_slot=data.time_slot,
        starts_at=starts_at_utc,
        ends_at=primary_ends_at_utc,
        status=AppointmentStatus.pending.value,
        queue_status="waiting",
        group_id=group_id,
        reviewed=False,
        is_multi_person=data.is_multi_person,
        multi_person_details=clean_multi,
    )
    db.add(primary_apt)

    if data.is_multi_person and companion_service is not None:
        tz = get_app_tz()
        companion_apt = AppointmentORM(
            id=f"apt-{uuid.uuid4().hex[:8]}",
            barber_id=barber.id,
            barber_name=barber.name,
            barber_avatar=barber.avatar,
            service_name=companion_service.name,
            price=companion_service.price,
            client_name=data.client_name,
            client_phone=data.client_phone,
            client_telegram_id=int(client_telegram_id),
            date_str=data.date_str,
            time_slot=primary_ends_at_utc.astimezone(tz).strftime("%H:%M"),
            starts_at=primary_ends_at_utc,
            ends_at=total_ends_at_utc,
            status=AppointmentStatus.pending.value,
            queue_status="waiting",
            group_id=group_id,
            reviewed=False,
            is_multi_person=True,
            multi_person_details=clean_multi,
        )
        db.add(companion_apt)

    await db.commit()
    await db.refresh(primary_apt)
    return primary_apt, total_price, barber


async def reschedule_appointment_atomic(
    db: AsyncSession,
    apt: AppointmentORM,
    barber: BarberORM,
    new_date_str: str,
    new_time_slot: str,
    is_client: bool,
    now_utc: Optional[datetime] = None,
) -> AppointmentORM:
    now_utc = now_utc or datetime.now(timezone.utc)
    if is_client:
        cancel_min = timedelta(hours=get_cancel_min_hours())
        if _normalize_utc(apt.starts_at) - now_utc < cancel_min:
            raise HTTPException(
                status_code=400,
                detail=f"Navbatni boshlanishidan kamida {get_cancel_min_hours()} soat oldin ko'chirish mumkin",
            )

    duration_min = int((_normalize_utc(apt.ends_at) - _normalize_utc(apt.starts_at)).total_seconds() / 60) or 35
    starts_at_utc, ends_at_utc = _validate_slot_rules(
        barber, new_date_str, new_time_slot, duration_min, now_utc
    )

    conflict_res = await db.execute(
        select(AppointmentORM.id).where(
            AppointmentORM.barber_id == barber.id,
            AppointmentORM.id != apt.id,
            AppointmentORM.status.in_(ACTIVE_CONFLICT_STATUSES),
            AppointmentORM.starts_at < ends_at_utc,
            AppointmentORM.ends_at > starts_at_utc,
        )
    )
    if conflict_res.first():
        raise HTTPException(status_code=409, detail="Bu vaqt allaqachon band qilingan")

    apt.date_str = new_date_str
    apt.time_slot = new_time_slot
    apt.starts_at = starts_at_utc
    apt.ends_at = ends_at_utc
    apt.reminder_sent = False
    await db.commit()
    await db.refresh(apt)
    return apt


def validate_status_transition(current_status: str, target_status: str) -> None:
    allowed = VALID_STATUS_TRANSITIONS.get(current_status, set())
    if target_status not in allowed:
        raise HTTPException(
            status_code=409,
            detail=f"Noto'g'ri status o'tishi: {current_status} -> {target_status}",
        )


async def get_appointment_by_id(db: AsyncSession, appointment_id: str) -> Optional[AppointmentORM]:
    result = await db.execute(select(AppointmentORM).where(AppointmentORM.id == appointment_id))
    return result.scalar_one_or_none()


async def list_appointments_for_barber(db: AsyncSession, barber_id: str) -> list[Appointment]:
    result = await db.execute(
        select(AppointmentORM)
        .where(AppointmentORM.barber_id == barber_id)
        .order_by(AppointmentORM.starts_at.desc())
    )
    return [appointment_orm_to_schema(a) for a in result.scalars().all()]


async def list_appointments_for_owner_tg(db: AsyncSession, owner_tg_id: int) -> list[Appointment]:
    stmt = (
        select(AppointmentORM)
        .join(BarberORM, AppointmentORM.barber_id == BarberORM.id)
        .where(BarberORM.telegram_id == int(owner_tg_id))
        .order_by(AppointmentORM.starts_at.desc())
    )
    result = await db.execute(stmt)
    return [appointment_orm_to_schema(a) for a in result.scalars().all()]


async def list_appointments_for_client(db: AsyncSession, client_tg_id: int) -> list[Appointment]:
    result = await db.execute(
        select(AppointmentORM)
        .where(AppointmentORM.client_telegram_id == int(client_tg_id))
        .order_by(AppointmentORM.starts_at.desc())
    )
    return [appointment_orm_to_schema(a) for a in result.scalars().all()]


async def list_pending_reminders(
    db: AsyncSession, now_utc: Optional[datetime] = None
) -> list[AppointmentORM]:
    now_utc = now_utc or datetime.now(timezone.utc)
    window_start = now_utc + timedelta(minutes=40)
    window_end = now_utc + timedelta(minutes=75)
    result = await db.execute(
        select(AppointmentORM).where(
            AppointmentORM.reminder_sent.is_(False),
            AppointmentORM.status.in_(["accepted", "pending"]),
            AppointmentORM.starts_at >= window_start,
            AppointmentORM.starts_at <= window_end,
        )
    )
    return list(result.scalars().all())
