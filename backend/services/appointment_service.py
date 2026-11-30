import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import Appointment, AppointmentCreate, AppointmentStatus
from db.models import AppointmentORM, BarberORM, ServiceORM

TASHKENT_TZ = timezone(timedelta(hours=5))


def compute_starts_ends_utc(date_str: str, time_slot: str, duration_minutes: int = 45) -> tuple[datetime, datetime]:
    try:
        local_dt = datetime.strptime(f"{date_str} {time_slot}", "%Y-%m-%d %H:%M").replace(tzinfo=TASHKENT_TZ)
        starts_at = local_dt.astimezone(timezone.utc)
    except ValueError:
        starts_at = datetime.now(timezone.utc)
    ends_at = starts_at + timedelta(minutes=max(5, duration_minutes))
    return starts_at, ends_at


def appointment_orm_to_schema(a: AppointmentORM) -> Appointment:
    return Appointment(
        id=a.id,
        barber_id=a.barber_id,
        barber_name=a.barber_name,
        barber_avatar=a.barber_avatar,
        service_name=a.service_name,
        price=a.price,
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
    )


async def create_appointment(
    db: AsyncSession,
    barber: BarberORM,
    service: ServiceORM,
    data: AppointmentCreate,
    client_telegram_id: int,
) -> AppointmentORM:
    total_price = service.price
    if data.is_multi_person and data.multi_person_details:
        total_price += data.multi_person_details.get("second_price", 0)

    duration_min = service.duration_minutes or 45
    starts_at, ends_at = compute_starts_ends_utc(data.date_str, data.time_slot, duration_min)
    group_id = f"grp-{uuid.uuid4().hex[:8]}" if data.is_multi_person else None

    apt = AppointmentORM(
        id=f"apt-{uuid.uuid4().hex[:8]}",
        barber_id=barber.id,
        barber_name=barber.name,
        barber_avatar=barber.avatar,
        service_name=service.name,
        price=total_price,
        client_name=data.client_name,
        client_phone=data.client_phone,
        client_telegram_id=int(client_telegram_id),
        date_str=data.date_str,
        time_slot=data.time_slot,
        starts_at=starts_at,
        ends_at=ends_at,
        status=AppointmentStatus.pending.value,
        queue_status="waiting",
        group_id=group_id,
        reviewed=False,
        is_multi_person=data.is_multi_person,
        multi_person_details=data.multi_person_details,
    )
    db.add(apt)
    await db.commit()
    await db.refresh(apt)
    return apt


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


async def list_pending_reminders(db: AsyncSession) -> list[AppointmentORM]:
    result = await db.execute(
        select(AppointmentORM).where(
            AppointmentORM.reminder_sent.is_(False),
            AppointmentORM.status.in_(["accepted", "pending"]),
        )
    )
    return list(result.scalars().all())
