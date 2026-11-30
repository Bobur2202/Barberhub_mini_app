import hashlib
import hmac
import json
import os
import sys
import time
from urllib.parse import urlencode

import pytest
from fastapi.testclient import TestClient

# Ensure backend directory is on sys.path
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
from database import Appointment, AppointmentStatus, Barber, Service  # noqa: E402


def build_init_data(user_id: int, first_name: str = "TestUser", auth_date: int | None = None, bot_token: str = TEST_BOT_TOKEN) -> str:
    if auth_date is None:
        auth_date = int(time.time())
    payload = {
        "auth_date": str(auth_date),
        "query_id": "AAHdF6IQAAAAAN0XohDhrOrc",
        "user": json.dumps({"id": user_id, "first_name": first_name, "username": f"user_{user_id}"}),
    }
    check_string = "\n".join(f"{k}={v}" for k, v in sorted(payload.items()))
    secret_key = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    payload["hash"] = hmac.new(secret_key, check_string.encode(), hashlib.sha256).hexdigest()
    return urlencode(payload)


def auth_header(user_id: int, **kwargs) -> dict:
    return {"Authorization": f"tma {build_init_data(user_id, **kwargs)}"}


@pytest.fixture(autouse=True)
def isolate_storage(monkeypatch):
    monkeypatch.setenv("BOT_TOKEN", TEST_BOT_TOKEN)
    monkeypatch.setenv("OWNER_ID", TEST_OWNER_ID)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DEV_USER_ID", "")

    orig_barbers = list(main.BARBERS_DB)
    orig_apts = list(main.APPOINTMENTS_DB)

    monkeypatch.setattr(main, "save_barbers_to_disk", lambda *a, **kw: None)
    monkeypatch.setattr(main, "save_appointments_to_disk", lambda *a, **kw: None)
    monkeypatch.setattr(main, "save_super_admins_to_disk", lambda *a, **kw: None)
    monkeypatch.setattr(main, "save_platform_settings_to_disk", lambda *a, **kw: None)
    monkeypatch.setattr(main, "load_super_admins_from_disk", lambda: [{"id": TEST_OWNER_ID, "role": "owner"}])

    barber_a = Barber(
        id="barber-a",
        name="Barber A",
        telegram_id=200001,
        services=[Service(id="svc-a", name="Haircut", duration="30 daq", price=50000)],
    )
    barber_b = Barber(
        id="barber-b",
        name="Barber B",
        telegram_id=200002,
        services=[Service(id="svc-b", name="Beard", duration="20 daq", price=30000)],
    )
    main.BARBERS_DB[:] = [barber_a, barber_b]

    apt_client_1 = Appointment(
        id="apt-c1",
        barber_id="barber-a",
        barber_name="Barber A",
        service_name="Haircut",
        price=50000,
        client_name="Client One",
        client_phone="+998901112233",
        client_telegram_id=300001,
        date_str="2026-12-01",
        time_slot="10:00",
        status=AppointmentStatus.completed,
        created_at="2026-11-30 10:00",
    )
    apt_client_2 = Appointment(
        id="apt-c2",
        barber_id="barber-b",
        barber_name="Barber B",
        service_name="Beard",
        price=30000,
        client_name="Client Two",
        client_phone="+998909998877",
        client_telegram_id=300002,
        date_str="2026-12-01",
        time_slot="11:00",
        status=AppointmentStatus.pending,
        created_at="2026-11-30 10:05",
    )
    main.APPOINTMENTS_DB[:] = [apt_client_1, apt_client_2]

    yield

    main.BARBERS_DB[:] = orig_barbers
    main.APPOINTMENTS_DB[:] = orig_apts


client = TestClient(main.app)


def test_missing_auth_header_returns_401():
    res = client.get("/api/appointments/client")
    assert res.status_code == 401


def test_forged_hash_returns_401():
    forged = build_init_data(300001)[:-4] + "0000"
    res = client.get("/api/appointments/client", headers={"Authorization": f"tma {forged}"})
    assert res.status_code == 401


def test_expired_auth_date_returns_401():
    old_time = int(time.time()) - 7200
    res = client.get("/api/appointments/client", headers=auth_header(300001, auth_date=old_time))
    assert res.status_code == 401


def test_dev_bypass_blocked_in_production(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEV_USER_ID", "300001")
    res = client.get("/api/appointments/client")
    assert res.status_code == 401


def test_client_cannot_read_or_modify_other_clients_appointments():
    res = client.get("/api/appointments/client", headers=auth_header(300001))
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["id"] == "apt-c1"

    cancel_res = client.patch("/api/appointments/apt-c2/cancel", headers=auth_header(300001))
    assert cancel_res.status_code == 403


def test_barber_a_cannot_modify_barber_b():
    res = client.post(
        "/api/barbers/barber-b/services",
        headers=auth_header(200001),
        json={"id": "svc-x", "name": "Hack", "duration": "10 daq", "price": 1000},
    )
    assert res.status_code == 403

    del_res = client.delete("/api/barbers/barber-b", headers=auth_header(200001))
    assert del_res.status_code == 403

    status_res = client.patch(
        "/api/admin/appointments/apt-c2/status?status=accepted",
        headers=auth_header(200001),
    )
    assert status_res.status_code == 403


def test_non_admin_gets_403_on_super_admin_endpoints():
    bcast = client.post(
        "/api/super-admin/broadcast",
        headers=auth_header(300001),
        json={"target": "all", "title": "Hi", "message": "Test"},
    )
    assert bcast.status_code == 403

    sub = client.post(
        "/api/super-admin/barbers/barber-a/subscription",
        headers=auth_header(300001),
        json={"action": "activate_paid"},
    )
    assert sub.status_code == 403

    access = client.get("/api/super-admin/check-access", headers=auth_header(300001))
    assert access.status_code == 200
    assert access.json()["is_super_admin"] is False


def test_post_barbers_cannot_set_is_verified_or_rating():
    res = client.post(
        "/api/barbers",
        headers=auth_header(400001),
        json={
            "name": "New Barber",
            "address": "Toshkent, Chilonzor",
            "is_verified": True,
            "rating": 1.0,
            "is_vip": True,
            "subscription_status": "active",
            "telegram_id": 200002,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["telegram_id"] == 400001
    assert body["is_verified"] is False
    assert body["is_vip"] is False
    assert body["rating"] == 5.0
    assert body["subscription_status"] == "trial"


def test_platform_settings_hides_payment_card():
    res = client.get("/api/platform/settings")
    assert res.status_code == 200
    data = res.json()
    assert "payment_card" not in data
    assert "payment_card_holder" not in data


def test_review_requires_completed_own_appointment_and_once_only():
    # Cannot review another client's appointment
    r1 = client.post(
        "/api/barbers/barber-b/reviews",
        headers=auth_header(300001),
        json={"appointment_id": "apt-c2", "rating": 5, "comment": "Good"},
    )
    assert r1.status_code == 403

    # Can review own completed appointment once
    r2 = client.post(
        "/api/barbers/barber-a/reviews",
        headers=auth_header(300001),
        json={"appointment_id": "apt-c1", "rating": 4, "comment": "Nice cut"},
    )
    assert r2.status_code == 200
    assert r2.json()["new_rating"] == 4.0

    # Second review on same appointment fails
    r3 = client.post(
        "/api/barbers/barber-a/reviews",
        headers=auth_header(300001),
        json={"appointment_id": "apt-c1", "rating": 5, "comment": "Again"},
    )
    assert r3.status_code == 400
