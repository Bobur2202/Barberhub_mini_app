import asyncio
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

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

TEST_BOT_TOKEN = "999999999:TEST_BOT_TOKEN_FOR_PYTEST_ONLY_12345"
TEST_OWNER_ID = "1000001"
TEST_WEBHOOK_SECRET = "super_secret_webhook_token_123"

os.environ["BOT_TOKEN"] = TEST_BOT_TOKEN
os.environ["OWNER_ID"] = TEST_OWNER_ID
os.environ["APP_ENV"] = "test"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"
os.environ["WEBHOOK_SECRET"] = TEST_WEBHOOK_SECRET

import bot as bot_module  # noqa: E402
import main  # noqa: E402
from db.models import AdminORM, AppointmentORM, BarberORM, BotUser, ServiceORM  # noqa: E402
from db.session import Base, get_db  # noqa: E402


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
    monkeypatch.setenv("WEBHOOK_SECRET", TEST_WEBHOOK_SECRET)
    monkeypatch.setenv("BOT_MODE", "webhook")

    db_file = tmp_path / "test_bot.db"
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
                    break_time={"enabled": False},
                    is_working_today=True,
                    days_off=[],
                    services=[
                        ServiceORM(id="srv-1", name="Soch olish", price=60000, duration_minutes=30),
                    ],
                )
            )
            session.add(BotUser(telegram_id=2001, first_name="Aziz", lang="uz", is_active=True))
            session.add(BotUser(telegram_id=3001, first_name="ClientRu", lang="ru", is_active=True))
            session.add(BotUser(telegram_id=3002, first_name="StoppedClient", lang="uz", is_active=False))
            session.add(BotUser(telegram_id=3003, first_name="BlockedClient", lang="en", is_active=True))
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


def test_booking_notification_reaches_only_barber_and_escapes_html(monkeypatch):
    mock_bot = AsyncMock()
    monkeypatch.setattr(main, "bot", mock_bot)

    client = TestClient(main.app)
    future_date = (datetime.now(timezone.utc) + timedelta(days=2)).strftime("%Y-%m-%d")
    r = client.post(
        "/api/appointments",
        json={
            "barber_id": "barber-1",
            "service_id": "srv-1",
            "client_name": "Ali <b>Evil</b> & Sons",
            "client_phone": "+998901234567",
            "date_str": future_date,
            "time_slot": "11:00",
        },
        headers=auth_header(3001),
    )
    assert r.status_code == 201

    assert mock_bot.send_message.await_count == 1
    call_kwargs = mock_bot.send_message.await_args.kwargs
    assert call_kwargs["chat_id"] == 2001
    assert "Ali &lt;b&gt;Evil&lt;/b&gt; &amp; Sons" in call_kwargs["text"]
    assert "<b>Evil</b>" not in call_kwargs["text"]


def test_callback_non_owner_rejected_and_barber_accept_updates_db(isolated_test_db, monkeypatch):
    TestSessionLocal = isolated_test_db
    mock_bot = AsyncMock()
    monkeypatch.setattr(bot_module, "AsyncSessionLocal", TestSessionLocal)

    now_utc = datetime.now(timezone.utc) + timedelta(days=1)

    async def seed_apt():
        async with TestSessionLocal() as db:
            db.add(
                AppointmentORM(
                    id="apt-cb-1",
                    barber_id="barber-1",
                    barber_name="Aziz Master",
                    service_name="Soch olish",
                    price=60000,
                    client_name="Client <b>One</b> & Co",
                    client_phone="+998901234567",
                    client_telegram_id=3001,
                    date_str=now_utc.strftime("%Y-%m-%d"),
                    time_slot="14:00",
                    starts_at=now_utc,
                    ends_at=now_utc + timedelta(minutes=30),
                    status="pending",
                )
            )
            await db.commit()

    asyncio.run(seed_apt())

    # 1. Stranger (9999) tries to accept -> rejected
    stranger_cb = SimpleNamespace(
        from_user=SimpleNamespace(id=9999, first_name="Stranger"),
        message=SimpleNamespace(text="New booking", edit_text=AsyncMock()),
        answer=AsyncMock(),
    )
    asyncio.run(
        bot_module.handle_apt_action(
            stranger_cb,
            bot_module.AptAction(action="accept", apt_id="apt-cb-1"),
            session_factory=TestSessionLocal,
            bot_instance=mock_bot,
        )
    )
    assert stranger_cb.answer.await_args.kwargs.get("show_alert") is True
    assert mock_bot.send_message.await_count == 0

    # Verify DB still pending
    async def get_status():
        async with TestSessionLocal() as db:
            res = await db.execute(select(AppointmentORM.status).where(AppointmentORM.id == "apt-cb-1"))
            return res.scalar_one()

    assert asyncio.run(get_status()) == "pending"

    # 2. Actual barber (2001) accepts -> DB updated to accepted & client (lang=ru) notified
    barber_cb = SimpleNamespace(
        from_user=SimpleNamespace(id=2001, first_name="Aziz"),
        message=SimpleNamespace(text="New booking <Ali>", edit_text=AsyncMock()),
        answer=AsyncMock(),
    )
    asyncio.run(
        bot_module.handle_apt_action(
            barber_cb,
            bot_module.AptAction(action="accept", apt_id="apt-cb-1"),
            session_factory=TestSessionLocal,
            bot_instance=mock_bot,
        )
    )
    assert asyncio.run(get_status()) == "accepted"
    assert mock_bot.send_message.await_count == 1
    client_msg = mock_bot.send_message.await_args.kwargs
    assert client_msg["chat_id"] == 3001
    assert "ПОДТВЕРЖДЕНА" in client_msg["text"]
    assert barber_cb.message.edit_text.await_count == 1
    assert "&lt;Ali&gt;" in barber_cb.message.edit_text.await_args.args[0]

    # 3. Pressing accept again handles "already processed" gracefully
    asyncio.run(
        bot_module.handle_apt_action(
            barber_cb,
            bot_module.AptAction(action="accept", apt_id="apt-cb-1"),
            session_factory=TestSessionLocal,
            bot_instance=mock_bot,
        )
    )
    assert mock_bot.send_message.await_count == 1  # No duplicate client notification


def test_broadcast_skips_inactive_and_deactivates_blocked(isolated_test_db, monkeypatch):
    TestSessionLocal = isolated_test_db

    async def fake_send_message(chat_id, text, parse_mode=None):
        if chat_id == 3003:
            raise Exception("TelegramForbiddenError: Forbidden: bot was blocked by the user")
        return SimpleNamespace(message_id=1)

    mock_bot = SimpleNamespace(send_message=AsyncMock(side_effect=fake_send_message))
    monkeypatch.setattr(main, "bot", mock_bot)

    client = TestClient(main.app)
    r = client.post(
        "/api/super-admin/broadcast",
        json={"target": "all", "title": "Yangilik & Sale", "message": "<b>50%</b> chegirma"},
        headers=auth_header(int(TEST_OWNER_ID)),
    )
    assert r.status_code == 200
    body = r.json()
    # Active users in DB: 2001, 3001, 3003 (3002 is is_active=False so skipped)
    assert body["recipients_count"] == 3
    assert body["sent_count"] == 2
    assert body["failed_count"] == 1

    sent_ids = [c.kwargs["chat_id"] for c in mock_bot.send_message.await_args_list]
    assert 3002 not in sent_ids
    assert "&amp;" in mock_bot.send_message.await_args_list[0].kwargs["text"]
    assert "&lt;b&gt;50%&lt;/b&gt;" in mock_bot.send_message.await_args_list[0].kwargs["text"]

    # Blocked user 3003 should now be is_active=False
    async def check_3003_active():
        async with TestSessionLocal() as db:
            res = await db.execute(select(BotUser.is_active).where(BotUser.telegram_id == 3003))
            return res.scalar_one()

    assert asyncio.run(check_3003_active()) is False


def test_webhook_secret_verification(monkeypatch):
    client = TestClient(main.app)
    r_bad = client.post(
        "/telegram/webhook",
        json={"update_id": 1},
        headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"},
    )
    assert r_bad.status_code == 403

    monkeypatch.setattr(main, "bot", None)
    r_ok = client.post(
        "/telegram/webhook",
        json={"update_id": 1},
        headers={"X-Telegram-Bot-Api-Secret-Token": TEST_WEBHOOK_SECRET},
    )
    assert r_ok.status_code == 200


def test_language_sync_uses_verified_token():
    client = TestClient(main.app)
    r_set = client.post("/api/user/language", json={"lang": "en"}, headers=auth_header(3001))
    assert r_set.status_code == 200
    assert r_set.json()["lang"] == "en"

    r_get = client.get("/api/user/language", headers=auth_header(3001))
    assert r_get.status_code == 200
    assert r_get.json()["lang"] == "en"
