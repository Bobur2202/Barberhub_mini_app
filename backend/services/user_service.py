from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models import BotUser


async def get_user_language(db: AsyncSession, user_id: int) -> str:
    result = await db.execute(select(BotUser).where(BotUser.telegram_id == int(user_id)))
    user = result.scalar_one_or_none()
    return user.lang if user and user.lang else "uz"


async def upsert_bot_user(
    db: AsyncSession,
    user_id: int,
    first_name: Optional[str] = None,
    lang: Optional[str] = None,
    is_active: bool = True,
) -> BotUser:
    result = await db.execute(select(BotUser).where(BotUser.telegram_id == int(user_id)))
    user = result.scalar_one_or_none()
    if user:
        if first_name is not None:
            user.first_name = first_name
        if lang is not None:
            user.lang = lang
        user.is_active = is_active
    else:
        user = BotUser(
            telegram_id=int(user_id),
            first_name=first_name,
            lang=lang or "uz",
            is_active=is_active,
        )
        db.add(user)
    await db.commit()
    await db.refresh(user)
    return user
