import os
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import DEFAULT_PLATFORM_SETTINGS
from db.models import AdminORM, AppointmentORM, BarberORM, BotUser, PlatformSettingORM


async def get_platform_settings(db: AsyncSession) -> dict[str, Any]:
    result = await db.execute(select(PlatformSettingORM))
    rows = result.scalars().all()
    merged = dict(DEFAULT_PLATFORM_SETTINGS)
    for row in rows:
        merged[row.key] = row.value
    return merged


async def update_platform_settings(db: AsyncSession, updates: dict[str, Any]) -> dict[str, Any]:
    for k, v in updates.items():
        if v is None:
            continue
        res = await db.execute(select(PlatformSettingORM).where(PlatformSettingORM.key == k))
        row = res.scalar_one_or_none()
        if row:
            row.value = v
        else:
            db.add(PlatformSettingORM(key=k, value=v))
    await db.commit()
    return await get_platform_settings(db)


async def list_super_admins(db: AsyncSession) -> list[dict[str, Any]]:
    result = await db.execute(select(AdminORM))
    admins = [
        {
            "id": a.id,
            "name": a.name,
            "role": a.role,
            "note": a.note or "",
            "added_at": a.added_at.isoformat() if a.added_at else "",
        }
        for a in result.scalars().all()
    ]
    owner_id = os.getenv("OWNER_ID", "").strip()
    if owner_id:
        found = False
        for a in admins:
            if str(a["id"]) == owner_id:
                a["role"] = "owner"
                found = True
                break
        if not found:
            owner_orm = AdminORM(
                id=owner_id,
                name="Platforma Egasi (Bosh Admin)",
                role="owner",
                added_at=datetime.now(timezone.utc),
            )
            db.add(owner_orm)
            await db.commit()
            admins.insert(
                0,
                {
                    "id": owner_id,
                    "name": "Platforma Egasi (Bosh Admin)",
                    "role": "owner",
                    "note": "",
                    "added_at": owner_orm.added_at.isoformat(),
                },
            )
    return admins


async def add_super_admin(
    db: AsyncSession, admin_id: str, name: str, note: str = ""
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    new_admin = AdminORM(
        id=admin_id,
        name=name,
        role="admin",
        note=note,
        added_at=datetime.now(timezone.utc),
    )
    db.add(new_admin)
    await db.commit()
    all_admins = await list_super_admins(db)
    return (
        {
            "id": new_admin.id,
            "name": new_admin.name,
            "role": new_admin.role,
            "note": new_admin.note or "",
            "added_at": new_admin.added_at.isoformat(),
        },
        all_admins,
    )


async def delete_super_admin(db: AsyncSession, admin_id: str) -> list[dict[str, Any]]:
    res = await db.execute(select(AdminORM).where(AdminORM.id == str(admin_id)))
    row = res.scalar_one_or_none()
    if row:
        await db.delete(row)
        await db.commit()
    return await list_super_admins(db)


async def get_broadcast_recipients(db: AsyncSession, target: str) -> list[int]:
    """Faqat bot_users jadvalidagi is_active=True foydalanuvchilarni rol bo'yicha qaytaradi."""
    res_users = await db.execute(
        select(BotUser.telegram_id).where(BotUser.is_active.is_(True))
    )
    active_ids = {int(tg_id) for (tg_id,) in res_users.all() if tg_id}
    if not active_ids:
        return []

    if target == "all":
        return sorted(active_ids)

    res_barbers = await db.execute(
        select(BarberORM.telegram_id).where(BarberORM.telegram_id.is_not(None))
    )
    barber_ids = {int(tg_id) for (tg_id,) in res_barbers.all() if tg_id}

    if target == "barbers":
        return sorted(active_ids & barber_ids)
    if target == "clients":
        return sorted(active_ids - barber_ids)
    return sorted(active_ids)


async def deactivate_bot_user(db: AsyncSession, telegram_id: int) -> None:
    res = await db.execute(select(BotUser).where(BotUser.telegram_id == int(telegram_id)))
    row = res.scalar_one_or_none()
    if row and row.is_active:
        row.is_active = False
        await db.commit()
