import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select  # noqa: E402

from db.models import BarberORM, ReviewORM, ServiceORM  # noqa: E402
from db.session import AsyncSessionLocal  # noqa: E402
from services.barber_service import parse_duration_minutes  # noqa: E402


async def seed_demo_barbers() -> None:
    data_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "data", "barbers.json")
    )
    if not os.path.exists(data_path):
        print(f"[SEED] Demo data file not found: {data_path}")
        return

    with open(data_path, "r", encoding="utf-8") as f:
        barbers_data = json.load(f)

    async with AsyncSessionLocal() as db:
        inserted = 0
        for item in barbers_data[:3]:
            b_id = item["id"]
            res = await db.execute(select(BarberORM).where(BarberORM.id == b_id))
            if res.scalar_one_or_none():
                continue

            barber = BarberORM(
                id=b_id,
                name=item["name"],
                role=item.get("role", "Erkaklar sartaroshi"),
                rating=float(item.get("rating", 5.0)),
                reviews_count=int(item.get("reviews_count", 0)),
                distance=item.get("distance", "1.0 km"),
                starting_price=int(item.get("starting_price", 50000)),
                address=item.get("address", "Toshkent shahri"),
                avatar=item.get("avatar", ""),
                bio=item.get("bio", ""),
                telegram_id=item.get("telegram_id"),
                phone=item.get("phone"),
                coordinates=item.get("coordinates"),
                trial_days_left=int(item.get("trial_days_left", 14)),
                is_trial=bool(item.get("is_trial", True)),
                subscription_status=item.get("subscription_status", "trial"),
                linked_card=item.get("linked_card"),
                payment_method=item.get("payment_method"),
                work_hours=item.get("work_hours", {"start": "09:00", "end": "22:00"}),
                break_time=item.get("break_time", {"enabled": True, "start": "13:00", "end": "14:00"}),
                salon_photos=item.get("salon_photos", []),
                is_working_today=bool(item.get("is_working_today", True)),
                days_off=item.get("days_off", []),
                before_after_gallery=item.get("before_after_gallery", []),
                loyalty_program=item.get("loyalty_program"),
                is_vip=bool(item.get("is_vip", False)),
                vip_expires_at=item.get("vip_expires_at"),
                custom_boosted_rating=item.get("custom_boosted_rating"),
                is_verified=bool(item.get("is_verified", False)),
                is_demo=True,
            )

            for svc in item.get("services", []):
                barber.services.append(
                    ServiceORM(
                        id=svc["id"],
                        barber_id=b_id,
                        name=svc["name"],
                        duration_minutes=parse_duration_minutes(svc.get("duration")),
                        price=int(svc["price"]),
                        old_price=svc.get("old_price"),
                        is_discount=bool(svc.get("is_discount", False)),
                        note=svc.get("note"),
                    )
                )

            for rev in item.get("reviews", []):
                barber.reviews.append(
                    ReviewORM(
                        id=rev["id"],
                        barber_id=b_id,
                        author=rev["author"],
                        rating=int(rev["rating"]),
                        date=rev["date"],
                        comment=rev["comment"],
                    )
                )

            db.add(barber)
            inserted += 1

        await db.commit()
        print(f"[SEED] Seeded {inserted} demo barbers (is_demo=True).")


if __name__ == "__main__":
    asyncio.run(seed_demo_barbers())
