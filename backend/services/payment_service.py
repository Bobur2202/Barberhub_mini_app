import base64
import hashlib
import hmac
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models import BarberORM, PaymentORM, PlatformSettingORM


PLAN_DURATIONS_DAYS = {
    "monthly": 30,
    "3_months": 90,
    "yearly": 365,
    "promo_7d": 7,
    "promo_30d": 30,
}

PLAN_DEFAULT_PRICES_UZS = {
    "monthly": 50000,
    "3_months": 135000,
    "yearly": 480000,
    "promo_7d": 40000,
    "promo_30d": 120000,
}

PLAN_STARS_PRICES = {
    "monthly": 250,
    "3_months": 675,
    "yearly": 2400,
    "promo_7d": 200,
    "promo_30d": 600,
}


async def _resolve_plan_amount(db: AsyncSession, purpose: str, plan_id: str, provider: str) -> int:
    if provider == "telegram_stars":
        if plan_id not in PLAN_STARS_PRICES:
            raise HTTPException(status_code=400, detail="Noto'g'ri tarif")
        return PLAN_STARS_PRICES[plan_id]

    res = await db.execute(select(PlatformSettingORM).where(PlatformSettingORM.key == "settings"))
    row = res.scalar_one_or_none()
    settings = row.value if row and isinstance(row.value, dict) else {}

    if purpose == "promotion" and plan_id == "promo_7d":
        return int(settings.get("vip_boost_price") or PLAN_DEFAULT_PRICES_UZS["promo_7d"])
    if purpose == "subscription" and plan_id == "monthly":
        return int(settings.get("subscription_price") or PLAN_DEFAULT_PRICES_UZS["monthly"])
    if plan_id not in PLAN_DEFAULT_PRICES_UZS:
        raise HTTPException(status_code=400, detail="Noto'g'ri tarif")
    return PLAN_DEFAULT_PRICES_UZS[plan_id]


async def create_pending_payment(
    db: AsyncSession,
    barber: BarberORM,
    purpose: str,
    plan_id: str,
    provider: str,
    bot=None,
) -> dict:
    if purpose not in ("subscription", "promotion"):
        raise HTTPException(status_code=400, detail="Noto'g'ri to'lov maqsadi")
    if provider not in ("telegram_stars", "click", "payme"):
        raise HTTPException(status_code=400, detail="Noto'g'ri to'lov tizimi")
    if plan_id not in PLAN_DURATIONS_DAYS:
        raise HTTPException(status_code=400, detail="Noto'g'ri tarif")

    amount = await _resolve_plan_amount(db, purpose, plan_id, provider)
    payment = PaymentORM(
        id=f"pay-{uuid.uuid4().hex[:12]}",
        barber_id=barber.id,
        provider=provider,
        purpose=purpose,
        plan_id=plan_id,
        amount=amount,
        status="pending",
    )
    db.add(payment)
    await db.commit()
    await db.refresh(payment)

    if provider == "telegram_stars":
        if not bot:
            raise HTTPException(status_code=503, detail="Telegram bot sozlanmagan")
        from aiogram.types import LabeledPrice

        title = "BarberHub Promoted" if purpose == "promotion" else "BarberHub Subscription"
        description = f"{plan_id} ({PLAN_DURATIONS_DAYS[plan_id]} kun)"
        invoice_url = await bot.create_invoice_link(
            title=title,
            description=description,
            payload=payment.id,
            provider_token="",  # Empty string for Telegram Stars (XTR)
            currency="XTR",
            prices=[LabeledPrice(label=title, amount=amount)],
        )
        return {
            "payment_id": payment.id,
            "status": payment.status,
            "provider": provider,
            "amount": amount,
            "currency": "XTR",
            "invoice_url": invoice_url,
        }

    if provider == "click":
        merchant_id = os.getenv("CLICK_MERCHANT_ID", "")
        service_id = os.getenv("CLICK_SERVICE_ID", "")
        if not merchant_id or not service_id:
            raise HTTPException(
                status_code=503,
                detail="Click to'lov tizimi hali sozlanmagan (CLICK_MERCHANT_ID / CLICK_SERVICE_ID kerak)",
            )
        # TODO: Return official Click checkout URL once merchant credentials are verified in production
        checkout_url = (
            f"https://my.click.uz/services/pay?service_id={service_id}"
            f"&merchant_id={merchant_id}&amount={amount}&transaction_param={payment.id}"
        )
        return {
            "payment_id": payment.id,
            "status": payment.status,
            "provider": "click",
            "amount": amount,
            "currency": "UZS",
            "invoice_url": checkout_url,
        }

    # Payme
    payme_merchant_id = os.getenv("PAYME_MERCHANT_ID", "")
    if not payme_merchant_id:
        raise HTTPException(
            status_code=503,
            detail="Payme to'lov tizimi hali sozlanmagan (PAYME_MERCHANT_ID kerak)",
        )
    # TODO: Encode Payme checkout params (m=...;ac.order_id=...;a=amount*100) in base64
    raw = f"m={payme_merchant_id};ac.payment_id={payment.id};a={amount * 100}"
    encoded = base64.b64encode(raw.encode("utf-8")).decode("ascii")
    return {
        "payment_id": payment.id,
        "status": payment.status,
        "provider": "payme",
        "amount": amount,
        "currency": "UZS",
        "invoice_url": f"https://checkout.paycom.uz/{encoded}",
    }


async def mark_payment_paid_and_activate(
    db: AsyncSession,
    payment_id: str,
    external_id: Optional[str] = None,
    now_utc: Optional[datetime] = None,
) -> tuple[PaymentORM, BarberORM]:
    now = now_utc or datetime.now(timezone.utc)
    res = await db.execute(select(PaymentORM).where(PaymentORM.id == payment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="To'lov topilmadi")

    res_b = await db.execute(select(BarberORM).where(BarberORM.id == payment.barber_id))
    barber = res_b.scalar_one_or_none()
    if not barber:
        raise HTTPException(status_code=404, detail="Usta topilmadi")

    if payment.status == "paid":
        return payment, barber

    days = PLAN_DURATIONS_DAYS.get(payment.plan_id or "monthly", 30)
    payment.status = "paid"
    payment.external_id = external_id or payment.external_id
    payment.paid_at = now

    if payment.purpose == "promotion":
        base = now
        if barber.promoted_until:
            try:
                existing = datetime.fromisoformat(barber.promoted_until.replace("Z", "+00:00"))
                if existing.tzinfo is None:
                    existing = existing.replace(tzinfo=timezone.utc)
                if existing > now:
                    base = existing
            except Exception:
                pass
        barber.is_promoted = True
        barber.promoted_until = (base + timedelta(days=days)).isoformat()
    else:
        base = now
        if barber.subscription_ends_at:
            try:
                existing = datetime.fromisoformat(barber.subscription_ends_at.replace("Z", "+00:00"))
                if existing.tzinfo is None:
                    existing = existing.replace(tzinfo=timezone.utc)
                if existing > now:
                    base = existing
            except Exception:
                pass
        barber.subscription_status = "active"
        barber.is_trial = False
        barber.payment_method = payment.provider
        barber.subscription_ends_at = (base + timedelta(days=days)).isoformat()

    await db.commit()
    await db.refresh(payment)
    await db.refresh(barber)
    return payment, barber


def verify_click_signature(
    click_trans_id: str,
    service_id: str,
    secret_key: str,
    merchant_trans_id: str,
    amount: str,
    action: str,
    sign_time: str,
    sign_string: str,
) -> bool:
    if not secret_key or not sign_string:
        return False
    raw = f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{amount}{action}{sign_time}"
    expected = hashlib.md5(raw.encode("utf-8")).hexdigest()
    return hmac.compare_digest(expected.lower(), sign_string.lower())


def verify_payme_auth(authorization: Optional[str], secret_key: str) -> bool:
    if not secret_key or not authorization or not authorization.startswith("Basic "):
        return False
    try:
        decoded = base64.b64decode(authorization[6:].strip()).decode("utf-8")
        _, provided_key = decoded.split(":", 1)
        return hmac.compare_digest(provided_key, secret_key)
    except Exception:
        return False


async def expire_subscriptions_and_promotions(
    db: AsyncSession, now_utc: Optional[datetime] = None
) -> dict:
    now = now_utc or datetime.now(timezone.utc)
    res = await db.execute(select(BarberORM))
    barbers = res.scalars().all()
    expired_subs = 0
    expired_promos = 0

    for b in barbers:
        if b.subscription_status == "active" and b.subscription_ends_at:
            try:
                ends = datetime.fromisoformat(b.subscription_ends_at.replace("Z", "+00:00"))
                if ends.tzinfo is None:
                    ends = ends.replace(tzinfo=timezone.utc)
                if ends < now:
                    b.subscription_status = "expired"
                    expired_subs += 1
            except Exception:
                pass
        if b.is_promoted and b.promoted_until:
            try:
                until = datetime.fromisoformat(b.promoted_until.replace("Z", "+00:00"))
                if until.tzinfo is None:
                    until = until.replace(tzinfo=timezone.utc)
                if until < now:
                    b.is_promoted = False
                    expired_promos += 1
            except Exception:
                pass

    if expired_subs or expired_promos:
        await db.commit()
    return {"expired_subscriptions": expired_subs, "expired_promotions": expired_promos}
