import asyncio
import hashlib
import hmac
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

TEST_BOT_TOKEN = "999999999:TEST_BOT_TOKEN_FOR_PYTEST_ONLY_12345"
TEST_OWNER_ID = "1000001"
TASHKENT_TZ = ZoneInfo("Asia/Tashkent")

os.environ["BOT_TOKEN"] = TEST_BOT_TOKEN
os.environ["OWNER_ID"] = TEST_OWNER_ID
os.environ["APP_ENV"] = "test"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import main  # noqa: E402
from db.models import AdminORM, AppointmentORM, BarberORM, ServiceORM  # noqa: E402
from db.session import Base, get_db  # noqa: E402
from services import appointment_service  # noqa: E402


def build_init_data(user_id: int, first_name: str = "TestUser") -> str:
    payload = {
        "auth_date": str(int(time.time())),
        "query_id": "AAHdF6IQAAAAAN0XohDhrOrc",
        "user": json.dumps({"id": user_id, "first_name": first_name, "username": f"user_{user_id}"}),
    }
    check_string = "\n".join(f"{k}={v}" for k, v in sorted(payload.items()))
    secret_key = hmac.new(b"WebAppData", TEST_BOT_TOKEN.encode(), hashlib.sha256).digest()
    payload["hash"] = hmac.new(secret_key, check_string.encode(), hashlib.sha256).hexdigest()
    return urlencode(payload)


def auth_header(user_id: int) -> dict:
    return {"Authorization": f"tma {build_init_data(user_id)}"}


def future_tashkent_date(days_ahead: int = 2) -> str:
    now_local = datetime.now(timezone.utc).astimezone(TASHKENT_TZ)
    return (now_local + timedelta(days=days_ahead)).strftime("%Y-%m-%d")


@pytest.fixture(autouse=True)
def isolated_test_db(tmp_path, monkeypatch):
    monkeypatch.setenv("BOT_TOKEN", TEST_BOT_TOKEN)
    monkeypatch.setenv("OWNER_ID", TEST_OWNER_ID)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DEV_USER_ID", "")
    monkeypatch.setenv("APP_TZ", "Asia/Tashkent")
    monkeypatch.setenv("SLOT_STEP_MIN", "15")
    monkeypatch.setenv("MIN_LEAD_MIN", "15")
    monkeypatch.setenv("CANCEL_MIN_HOURS", "2")

    db_file = tmp_path / "test_booking.db"
    test_engine = create_async_engine(f"sqlite+aiosqlite:///{db_file.as_posix()}", future=True)
    TestSessionLocal = async_sessionmaker(bind=test_engine, class_=AsyncSession, expire_on_commit=False)

    async def setup_db():
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with TestSessionLocal() as session:
            session.add(AdminORM(id=TEST_OWNER_ID, name="Owner", role="owner"))
            session.add(
                BarberORM(
                    id="barber-1",
                    telegram_id=2001,
                    name="Aziz Master",
                    address="Chilonzor",
                    work_hours={"start": "09:00", "end": "22:00"},
                    break_time={"enabled": True, "start": "13:00", "end": "14:00"},
                    is_working_today=True,
                    days_off=[],
                    services=[
                        ServiceORM(id="srv-35", name="Soch olish", price=60000, duration_minutes=35),
                        ServiceORM(id="srv-50", name="Kompleks", price=90000, duration_minutes=50),
                        ServiceORM(id="srv-20", name="Bola", price=40000, duration_minutes=20),
                    ],
                )
            )
            await session.commit()

    asyncio.run(setup_db())

    async def override_get_db():
        async with TestSessionLocal() as session:
            yield session

    main.app.dependency_overrides[get_db] = override_get_db
    yield TestSessionLocal
    main.app.dependency_overrides.clear()
    asyncio.run(test_engine.dispose())


def booking_payload(date_str: str, time_slot: str, service_id: str = "srv-35", **extra):
    payload = {
        "barber_id": "barber-1",
        "service_id": service_id,
        "client_name": "Ali Valiyev",
        "client_phone": "+998901234567",
        "date_str": date_str,
        "time_slot": time_slot,
    }
    payload.update(extra)
    return payload


def test_overlap_rejected_and_adjacent_allowed():
    client = TestClient(main.app)
    d = future_tashkent_date(2)

    r1 = client.post("/api/appointments", json=booking_payload(d, "10:00", "srv-35"), headers=auth_header(3001))
    assert r1.status_code == 201
    assert r1.json()["price"] == 60000

    # Overlapping 10:15 conflicts with [10:00, 10:35)
    r_overlap = client.post("/api/appointments", json=booking_payload(d, "10:15", "srv-35"), headers=auth_header(3002))
    assert r_overlap.status_code == 409

    # Adjacent 10:45 [10:45, 11:20) is allowed
    r_adj = client.post("/api/appointments", json=booking_payload(d, "10:45", "srv-35"), headers=auth_header(3002))
    assert r_adj.status_code == 201


def test_service_duration_35_vs_50_min_in_availability():
    client = TestClient(main.app)
    d = future_tashkent_date(2)

    # Book 50-min service at 10:00 -> occupies [10:00, 10:50)
    r1 = client.post("/api/appointments", json=booking_payload(d, "10:00", "srv-50"), headers=auth_header(3001))
    assert r1.status_code == 201

    avail = client.get(f"/api/barbers/barber-1/availability?date={d}&service_id=srv-35")
    assert avail.status_code == 200
    slots = {s["time"]: s["status"] for s in avail.json()["slots"]}
    assert slots["10:00"] == "booked"
    assert slots["10:30"] == "booked"
    assert slots["10:45"] == "booked"
    assert slots["11:00"] == "available"


def test_break_time_respected():
    client = TestClient(main.app)
    d = future_tashkent_date(2)

    avail = client.get(f"/api/barbers/barber-1/availability?date={d}&service_id=srv-35")
    assert avail.status_code == 200
    slots = {s["time"]: s["status"] for s in avail.json()["slots"]}
    assert slots["13:00"] == "break"
    assert slots["13:30"] == "break"

    # Attempting to book 12:45 (35 min -> ends 13:20) overlaps break 13:00-14:00 -> 409
    r = client.post("/api/appointments", json=booking_payload(d, "12:45", "srv-35"), headers=auth_header(3001))
    assert r.status_code == 409


def test_past_slot_rejected():
    client = TestClient(main.app)
    yesterday = future_tashkent_date(-1)

    avail = client.get(f"/api/barbers/barber-1/availability?date={yesterday}&service_id=srv-35")
    assert avail.status_code == 200
    assert all(s["status"] == "past" for s in avail.json()["slots"])

    r = client.post("/api/appointments", json=booking_payload(yesterday, "10:00", "srv-35"), headers=auth_header(3001))
    assert r.status_code in (400, 409)


def test_concurrent_bookings_one_201_one_409():
    d = future_tashkent_date(3)

    async def run_concurrent():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
            p = booking_payload(d, "15:00", "srv-35")
            r1, r2 = await asyncio.gather(
                ac.post("/api/appointments", json=p, headers=auth_header(4001)),
                ac.post("/api/appointments", json=p, headers=auth_header(4002)),
            )
            return sorted([r1.status_code, r2.status_code])

    statuses = asyncio.run(run_concurrent())
    assert statuses == [201, 409]


def test_timezone_edge_2330_tashkent_vs_utc():
    # 2026-06-15 23:30 Asia/Tashkent (UTC+5) == 2026-06-15 18:30 UTC
    starts_at, ends_at = appointment_service.compute_starts_ends_utc("2026-06-15", "23:30", 30)
    assert starts_at.tzinfo == timezone.utc
    assert starts_at == datetime(2026, 6, 15, 18, 30, tzinfo=timezone.utc)
    assert ends_at == datetime(2026, 6, 15, 19, 0, tzinfo=timezone.utc)


def test_duo_booking_atomic_and_group_id():
    client = TestClient(main.app)
    d = future_tashkent_date(4)

    # Book 10:30 for 35 min -> occupies [10:30, 11:05)
    r_block = client.post("/api/appointments", json=booking_payload(d, "10:30", "srv-35"), headers=auth_header(3001))
    assert r_block.status_code == 201

    # Duo booking at 10:00 with srv-35 (35m) + companion srv-20 (20m) needs [10:00, 10:55) -> conflicts with 10:30!
    duo_conflict = booking_payload(
        d,
        "10:00",
        "srv-35",
        is_multi_person=True,
        multi_person_details={"companion_service_id": "srv-20", "companion_service": "Bola", "second_price": 40000},
    )
    r_fail = client.post("/api/appointments", json=duo_conflict, headers=auth_header(3002))
    assert r_fail.status_code == 409

    # Duo booking at 11:15 fits [11:15, 12:10) cleanly and computes total price 60000 + 40000 = 100000
    duo_ok = booking_payload(
        d,
        "11:15",
        "srv-35",
        is_multi_person=True,
        multi_person_details={"companion_service_id": "srv-20", "companion_service": "Bola", "second_price": 40000},
    )
    r_ok = client.post("/api/appointments", json=duo_ok, headers=auth_header(3002))
    assert r_ok.status_code == 201
    body = r_ok.json()
    assert body["price"] == 100000
    assert body["group_id"] is not None


def test_cancel_and_reschedule_2h_rule_and_status_machine(isolated_test_db):
    client = TestClient(main.app)
    d = future_tashkent_date(2)

    r1 = client.post("/api/appointments", json=booking_payload(d, "16:00", "srv-35"), headers=auth_header(5001))
    assert r1.status_code == 201
    apt_id = r1.json()["id"]

    # Reschedule >= 2h ahead works
    r_resch = client.patch(
        f"/api/appointments/{apt_id}/reschedule",
        json={"date_str": d, "time_slot": "17:00"},
        headers=auth_header(5001),
    )
    assert r_resch.status_code == 200
    assert r_resch.json()["time_slot"] == "17:00"

    # Status state machine: pending -> accepted -> in_progress -> completed
    assert client.patch(f"/api/admin/appointments/{apt_id}/status?status=accepted", headers=auth_header(2001)).status_code == 200
    assert client.patch(f"/api/admin/appointments/{apt_id}/status?status=in_progress", headers=auth_header(2001)).status_code == 200
    assert client.patch(f"/api/admin/appointments/{apt_id}/status?status=completed", headers=auth_header(2001)).status_code == 200

    # Invalid transition completed -> pending returns 409
    r_invalid = client.patch(f"/api/admin/appointments/{apt_id}/status?status=pending", headers=auth_header(2001))
    assert r_invalid.status_code == 409

    # Insert an appointment 30 minutes from now -> client cannot cancel (< 2 hours)
    TestSessionLocal = isolated_test_db
    soon_utc = datetime.now(timezone.utc) + timedelta(minutes=30)
    soon_local = soon_utc.astimezone(TASHKENT_TZ)

    async def seed_soon():
        async with TestSessionLocal() as session:
            session.add(
                AppointmentORM(
                    id="apt-soon",
                    barber_id="barber-1",
                    barber_name="Aziz Master",
                    service_name="Soch olish",
                    price=60000,
                    client_name="Ali",
                    client_phone="+998901234567",
                    client_telegram_id=5001,
                    date_str=soon_local.strftime("%Y-%m-%d"),
                    time_slot=soon_local.strftime("%H:%M"),
                    starts_at=soon_utc,
                    ends_at=soon_utc + timedelta(minutes=35),
                    status="pending",
                )
            )
            await session.commit()

    asyncio.run(seed_soon())

    r_cancel_late = client.patch("/api/appointments/apt-soon/cancel", headers=auth_header(5001))
    assert r_cancel_late.status_code == 409
