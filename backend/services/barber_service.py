import re
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from database import Barber, BarberCreate, Review, Service
from db.models import BarberORM, ReviewORM, ServiceORM


def parse_duration_minutes(duration: str | int | None) -> int:
    if isinstance(duration, int):
        return max(5, duration)
    if not duration:
        return 35
    match = re.search(r"\d+", str(duration))
    return max(5, int(match.group(0))) if match else 35


def format_duration_display(minutes: int) -> str:
    return f"{minutes} daq"


def service_orm_to_schema(s: ServiceORM) -> Service:
    return Service(
        id=s.id,
        name=s.name,
        duration=format_duration_display(s.duration_minutes),
        price=s.price,
        old_price=s.old_price,
        is_discount=s.is_discount,
        note=s.note,
    )


def review_orm_to_schema(r: ReviewORM) -> Review:
    return Review(
        id=r.id,
        author=r.author,
        rating=r.rating,
        date=r.date,
        comment=r.comment,
    )


def barber_orm_to_schema(b: BarberORM) -> Barber:
    return Barber(
        id=b.id,
        name=b.name,
        role=b.role,
        rating=b.rating,
        reviews_count=b.reviews_count,
        distance=b.distance,
        starting_price=b.starting_price,
        address=b.address,
        avatar=b.avatar,
        bio=b.bio,
        telegram_id=b.telegram_id,
        phone=b.phone,
        coordinates=b.coordinates,
        services=[service_orm_to_schema(s) for s in (b.services or [])],
        reviews=[review_orm_to_schema(r) for r in (b.reviews or [])],
        trial_days_left=b.trial_days_left,
        is_trial=b.is_trial,
        subscription_status=b.subscription_status,
        subscription_ends_at=b.subscription_ends_at,
        payment_method=b.payment_method,
        work_hours=b.work_hours,
        break_time=b.break_time,
        salon_photos=b.salon_photos or [],
        is_working_today=b.is_working_today,
        days_off=b.days_off or [],
        before_after_gallery=b.before_after_gallery or [],
        loyalty_program=b.loyalty_program,
        is_promoted=b.is_promoted,
        promoted_until=b.promoted_until,
        is_verified=b.is_verified,
        is_demo=b.is_demo,
    )


def _is_actively_promoted(b: BarberORM) -> bool:
    if not b.is_promoted:
        return False
    if not b.promoted_until:
        return True
    try:
        until = datetime.fromisoformat(b.promoted_until.replace("Z", "+00:00"))
        if until.tzinfo is None:
            from datetime import timezone
            until = until.replace(tzinfo=timezone.utc)
        from datetime import timezone
        return until >= datetime.now(timezone.utc)
    except Exception:
        return bool(b.is_promoted)


async def list_barbers(
    db: AsyncSession, query: Optional[str] = None, only_verified: bool = True
) -> list[Barber]:
    stmt = select(BarberORM).options(
        selectinload(BarberORM.services), selectinload(BarberORM.reviews)
    )
    if only_verified:
        stmt = stmt.where(BarberORM.is_verified.is_(True))
    result = await db.execute(stmt)
    rows = result.scalars().all()
    rows_sorted = sorted(
        rows,
        key=lambda b: (not _is_actively_promoted(b), -(float(b.rating) if b.rating is not None else -1.0)),
    )
    if query:
        q = query.lower()
        rows_sorted = [
            b for b in rows_sorted if q in b.name.lower() or q in b.role.lower()
        ]
    return [barber_orm_to_schema(b) for b in rows_sorted]


async def get_barber_orm(db: AsyncSession, barber_id: str) -> Optional[BarberORM]:
    stmt = (
        select(BarberORM)
        .options(selectinload(BarberORM.services), selectinload(BarberORM.reviews))
        .where(BarberORM.id == barber_id)
    )
    result = await db.execute(stmt)
    b = result.scalar_one_or_none()
    if b:
        return b
    if str(barber_id).isdigit():
        stmt2 = (
            select(BarberORM)
            .options(selectinload(BarberORM.services), selectinload(BarberORM.reviews))
            .where(BarberORM.telegram_id == int(barber_id))
        )
        res2 = await db.execute(stmt2)
        return res2.scalar_one_or_none()
    return None


async def get_barber_by_telegram(db: AsyncSession, telegram_id: int) -> Optional[BarberORM]:
    stmt = (
        select(BarberORM)
        .options(selectinload(BarberORM.services), selectinload(BarberORM.reviews))
        .where(BarberORM.telegram_id == int(telegram_id))
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def upsert_barber_for_owner(
    db: AsyncSession, data: BarberCreate, caller_tg_id: int, trial_days: int = 14
) -> Barber:
    existing = await get_barber_by_telegram(db, caller_tg_id)
    if existing:
        existing.name = data.name
        existing.role = data.role
        existing.address = data.address
        existing.bio = data.bio
        existing.avatar = data.avatar
        existing.coordinates = data.coordinates
        if data.work_hours is not None:
            existing.work_hours = data.work_hours
        if data.break_time is not None:
            existing.break_time = data.break_time
        if data.starting_price is not None:
            existing.starting_price = data.starting_price
        if data.distance is not None:
            existing.distance = data.distance
        if data.phone is not None:
            existing.phone = data.phone
        existing.services.clear()
        for svc in data.services:
            existing.services.append(
                ServiceORM(
                    id=svc.id,
                    barber_id=existing.id,
                    name=svc.name,
                    duration_minutes=parse_duration_minutes(svc.duration),
                    price=svc.price,
                    old_price=svc.old_price,
                    is_discount=svc.is_discount,
                    note=svc.note,
                )
            )
        await db.commit()
        await db.refresh(existing)
        return barber_orm_to_schema(existing)

    new_id = f"barber-{uuid.uuid4().hex[:8]}"
    barber = BarberORM(
        id=new_id,
        name=data.name,
        role=data.role,
        address=data.address,
        bio=data.bio,
        avatar=data.avatar,
        coordinates=data.coordinates,
        work_hours=data.work_hours or {"start": "09:00", "end": "22:00"},
        break_time=data.break_time or {"enabled": True, "start": "13:00", "end": "14:00"},
        starting_price=data.starting_price if data.starting_price is not None else 50000,
        distance=data.distance or "0.8 km",
        phone=data.phone,
        telegram_id=caller_tg_id,
        rating=None,
        reviews_count=0,
        is_promoted=False,
        promoted_until=None,
        is_verified=False,
        trial_days_left=trial_days,
        is_trial=True,
        subscription_status="trial",
        is_demo=False,
    )
    for svc in data.services:
        barber.services.append(
            ServiceORM(
                id=svc.id,
                barber_id=new_id,
                name=svc.name,
                duration_minutes=parse_duration_minutes(svc.duration),
                price=svc.price,
                old_price=svc.old_price,
                is_discount=svc.is_discount,
                note=svc.note,
            )
        )
    db.add(barber)
    await db.commit()
    await db.refresh(barber)
    return barber_orm_to_schema(barber)


async def delete_barber(db: AsyncSession, barber: BarberORM) -> None:
    await db.delete(barber)
    await db.commit()


async def add_service(db: AsyncSession, barber: BarberORM, svc: Service) -> Service:
    orm_svc = ServiceORM(
        id=svc.id,
        barber_id=barber.id,
        name=svc.name,
        duration_minutes=parse_duration_minutes(svc.duration),
        price=svc.price,
        old_price=svc.old_price,
        is_discount=svc.is_discount,
        note=svc.note,
    )
    db.add(orm_svc)
    await db.commit()
    return service_orm_to_schema(orm_svc)


async def update_service(
    db: AsyncSession, barber: BarberORM, service_id: str, updated: Service
) -> Optional[Service]:
    for s in barber.services:
        if s.id == service_id:
            s.name = updated.name
            s.duration_minutes = parse_duration_minutes(updated.duration)
            s.price = updated.price
            s.old_price = updated.old_price
            s.is_discount = updated.is_discount
            s.note = updated.note
            await db.commit()
            return service_orm_to_schema(s)
    return None


async def delete_service(db: AsyncSession, barber: BarberORM, service_id: str) -> None:
    barber.services = [s for s in barber.services if s.id != service_id]
    await db.commit()


async def add_review_and_recompute(
    db: AsyncSession,
    barber: BarberORM,
    author: str,
    rating: int,
    comment: str,
) -> tuple[Review, float, int]:
    new_rev = ReviewORM(
        id=f"rev-{uuid.uuid4().hex[:8]}",
        barber_id=barber.id,
        author=author,
        rating=rating,
        date=datetime.now().strftime("%d-%m-%Y"),
        comment=comment,
    )
    barber.reviews.insert(0, new_rev)
    all_ratings = [r.rating for r in barber.reviews if r.rating > 0]
    if all_ratings:
        barber.rating = round(sum(all_ratings) / len(all_ratings), 1)
    barber.reviews_count = len(barber.reviews)
    await db.commit()
    return review_orm_to_schema(new_rev), barber.rating, barber.reviews_count
