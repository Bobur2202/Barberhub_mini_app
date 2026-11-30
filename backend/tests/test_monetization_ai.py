import asyncio
import base64
import hashlib
import hmac
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock
from urllib.parse import urlencode

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

TEST_BOT_TOKEN = "999999999:TEST_BOT_TOKEN_FOR_PYTEST_ONLY_12345"
TEST_OWNER_ID = "1000001"

os.environ["BOT_TOKEN"] = TEST_BOT_TOKEN
os.environ["OWNER_ID"] = TEST_OWNER_ID
os.environ["APP_ENV"] = "test"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import main  # noqa: E402
from db.models import AdminORM, BarberORM, PaymentORM, ServiceORM  # noqa: E402
from db.session import Base, get_db  # noqa: E402
from services import payment_service  # noqa: E402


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


@pytest.fixture(autouse=True)
def isolated_test_db(tmp_path, monkeypatch):
    monkeypatch.setenv("BOT_TOKEN", TEST_BOT_TOKEN)
    monkeypatch.setenv("OWNER_ID", TEST_OWNER_ID)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DEV_USER_ID", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    db_file = tmp_path / "test_monetization.db"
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
                    rating=None,
                    reviews_count=0,
                    is_promoted=False,
                    services=[ServiceORM(id="srv-1", name="Soch olish", price=60000, duration_minutes=30)],
                )
            )
            await session.commit()

    asyncio.run(setup_db())

    async def override_get_db():
        async with TestSessionLocal() as session:
            yield session

    main.app.dependency_overrides[get_db] = override_get_db
    prev_limiter_enabled = main.limiter.enabled
    main.limiter.enabled = False
    yield TestSessionLocal
    main.limiter.enabled = prev_limiter_enabled
    main.app.dependency_overrides.clear()
    asyncio.run(test_engine.dispose())


def test_new_barber_rating_is_null_and_fake_endpoints_removed():
    client = TestClient(main.app)

    r_reg = client.post(
        "/api/barbers",
        json={
            "name": "Yangi Usta",
            "address": "Yunusobod",
            "services": [{"id": "s1", "name": "Soch olish", "duration": "30 daq", "price": 50000}],
        },
        headers=auth_header(7001),
    )
    assert r_reg.status_code == 200
    body = r_reg.json()
    assert body["rating"] is None
    assert body["is_promoted"] is False
    assert "custom_boosted_rating" not in body
    assert "linked_card" not in body

    # Old unverified endpoints must be gone
    assert client.post("/api/barbers/barber-1/vip-boost", headers=auth_header(2001)).status_code == 404
    assert client.post("/api/barbers/barber-1/card", json={}, headers=auth_header(2001)).status_code == 404
    assert client.post("/api/barbers/barber-1/subscription", json={}, headers=auth_header(2001)).status_code == 404


def test_telegram_stars_payment_pending_then_activated_and_expired(isolated_test_db, monkeypatch):
    TestSessionLocal = isolated_test_db
    mock_bot = SimpleNamespace(
        create_invoice_link=AsyncMock(return_value="https://t.me/$mock_stars_invoice")
    )
    monkeypatch.setattr(main, "bot", mock_bot)

    client = TestClient(main.app)
    r_pay = client.post(
        "/api/payments",
        json={"barber_id": "barber-1", "purpose": "promotion", "plan_id": "promo_7d", "provider": "telegram_stars"},
        headers=auth_header(2001),
    )
    assert r_pay.status_code == 200
    pay_data = r_pay.json()
    assert pay_data["status"] == "pending"
    assert pay_data["invoice_url"] == "https://t.me/$mock_stars_invoice"

    # Before payment is confirmed, barber is still NOT promoted
    r_b_before = client.get("/api/barbers/barber-1")
    assert r_b_before.json()["is_promoted"] is False

    # Simulate verified successful_payment
    async def confirm():
        async with TestSessionLocal() as db:
            await payment_service.mark_payment_paid_and_activate(
                db, pay_data["payment_id"], external_id="tg_charge_123"
            )

    asyncio.run(confirm())
    r_b_after = client.get("/api/barbers/barber-1")
    assert r_b_after.json()["is_promoted"] is True
    assert r_b_after.json()["promoted_until"] is not None
    assert r_b_after.json()["rating"] is None  # Rating never manipulated!

    # Daily expiry job expires promotion when past promoted_until
    async def expire_in_future():
        async with TestSessionLocal() as db:
            return await payment_service.expire_subscriptions_and_promotions(
                db, now_utc=datetime.now(timezone.utc) + timedelta(days=30)
            )

    exp_res = asyncio.run(expire_in_future())
    assert exp_res["expired_promotions"] == 1
    assert client.get("/api/barbers/barber-1").json()["is_promoted"] is False


def test_click_and_payme_webhook_signature_validation(isolated_test_db, monkeypatch):
    TestSessionLocal = isolated_test_db
    monkeypatch.setenv("CLICK_SECRET_KEY", "click_secret_abc")
    monkeypatch.setenv("PAYME_SECRET_KEY", "payme_secret_xyz")

    async def seed_payment(pid: str, provider: str):
        async with TestSessionLocal() as db:
            db.add(
                PaymentORM(
                    id=pid,
                    barber_id="barber-1",
                    provider=provider,
                    purpose="subscription",
                    plan_id="monthly",
                    amount=50000,
                    status="pending",
                )
            )
            await db.commit()

    asyncio.run(seed_payment("pay-click-1", "click"))
    asyncio.run(seed_payment("pay-payme-1", "payme"))

    client = TestClient(main.app)

    # 1. Click invalid signature -> 403
    r_bad_click = client.post(
        "/api/payments/webhook/click",
        json={
            "click_trans_id": "111",
            "service_id": "22",
            "merchant_trans_id": "pay-click-1",
            "amount": "50000",
            "action": "1",
            "sign_time": "2026-11-30 12:00:00",
            "sign_string": "invalid",
        },
    )
    assert r_bad_click.status_code == 403

    # Valid Click signature -> 200 & activates subscription
    raw = "111" + "22" + "click_secret_abc" + "pay-click-1" + "50000" + "1" + "2026-11-30 12:00:00"
    valid_sig = hashlib.md5(raw.encode("utf-8")).hexdigest()
    r_ok_click = client.post(
        "/api/payments/webhook/click",
        json={
            "click_trans_id": "111",
            "service_id": "22",
            "merchant_trans_id": "pay-click-1",
            "amount": "50000",
            "action": "1",
            "sign_time": "2026-11-30 12:00:00",
            "sign_string": valid_sig,
        },
    )
    assert r_ok_click.status_code == 200
    assert client.get("/api/barbers/barber-1").json()["subscription_status"] == "active"

    # 2. Payme invalid auth -> 403
    r_bad_payme = client.post(
        "/api/payments/webhook/payme",
        json={"id": 1, "method": "PerformTransaction", "params": {"account": {"payment_id": "pay-payme-1"}}},
        headers={"Authorization": "Basic " + base64.b64encode(b"Paycom:wrong").decode()},
    )
    assert r_bad_payme.status_code == 403

    # Valid Payme auth -> 200
    r_ok_payme = client.post(
        "/api/payments/webhook/payme",
        json={"id": 1, "method": "PerformTransaction", "params": {"id": "pm_1", "account": {"payment_id": "pay-payme-1"}}},
        headers={"Authorization": "Basic " + base64.b64encode(b"Paycom:payme_secret_xyz").decode()},
    )
    assert r_ok_payme.status_code == 200


def test_ai_advisor_503_without_key_and_manual_mode_and_header_key(monkeypatch):
    client = TestClient(main.app)

    # 1. Without GEMINI_API_KEY -> 503 (never MD5 hash fallback)
    r_503 = client.post(
        "/api/ai/hairstyle-advisor",
        json={"image_base64": "data:image/jpeg;base64,AAAA"},
        headers=auth_header(3001),
    )
    assert r_503.status_code == 503

    # 2. Manual shape selection works without AI key and labels honestly
    r_manual = client.post(
        "/api/ai/hairstyle-advisor",
        json={"face_shape_hint": "square"},
        headers=auth_header(3001),
    )
    assert r_manual.status_code == 200
    assert r_manual.json()["face_shape"] == "Kvadrat"
    assert r_manual.json()["ai_powered_by"] == "Suggestions for the shape you selected"
    assert r_manual.json()["mode"] == "manual_shape_selection"

    # 3. With GEMINI_API_KEY, key is sent in x-goog-api-key header (NOT URL)
    monkeypatch.setenv("GEMINI_API_KEY", "fake_gemini_key_for_test")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.8-flash")
    captured = {}

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, headers=None, json=None):
            captured["url"] = url
            captured["headers"] = headers or {}
            return httpx.Response(
                200,
                json={
                    "candidates": [
                        {"content": {"parts": [{"text": '{"face_shape": "round", "notes": "ok"}'}]}}
                    ]
                },
                request=httpx.Request("POST", url),
            )

    monkeypatch.setattr(httpx, "AsyncClient", FakeAsyncClient)
    r_ai = client.post(
        "/api/ai/hairstyle-advisor",
        json={"image_base64": "data:image/jpeg;base64,AAAA"},
        headers=auth_header(3001),
    )
    assert r_ai.status_code == 200
    assert r_ai.json()["face_shape"] == "Dumaloq"
    assert "fake_gemini_key_for_test" not in captured["url"]
    assert captured["headers"].get("x-goog-api-key") == "fake_gemini_key_for_test"
