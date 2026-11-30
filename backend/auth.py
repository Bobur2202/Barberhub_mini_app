import hashlib
import hmac
import json
import os
import time
from typing import Optional
from urllib.parse import parse_qsl

from fastapi import Depends, Header, HTTPException


def get_bot_token() -> str:
    return os.getenv("BOT_TOKEN", "").strip()


def get_owner_id() -> str:
    return os.getenv("OWNER_ID", "").strip()


def validate_init_data(init_data: str, bot_token: str, max_age_seconds: int = 3600) -> dict:
    """Validate Telegram WebApp initData using HMAC-SHA256."""
    if not bot_token:
        raise HTTPException(status_code=500, detail="BOT_TOKEN is not configured")
    if not init_data:
        raise HTTPException(status_code=401, detail="Missing initData")

    data = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = data.pop("hash", None)
    if not received_hash:
        raise HTTPException(status_code=401, detail="Invalid initData: missing hash")

    check_string = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret_key = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    calculated_hash = hmac.new(secret_key, check_string.encode(), hashlib.sha256).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        raise HTTPException(status_code=401, detail="Invalid initData")

    try:
        auth_date = int(data.get("auth_date", 0))
    except (TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid auth_date")

    if auth_date <= 0 or (time.time() - auth_date) > max_age_seconds:
        raise HTTPException(status_code=401, detail="initData expired")

    raw_user = data.get("user")
    if not raw_user:
        raise HTTPException(status_code=401, detail="Invalid initData: missing user")

    try:
        user = json.loads(raw_user)
    except json.JSONDecodeError:
        raise HTTPException(status_code=401, detail="Invalid initData: malformed user")

    if not isinstance(user, dict) or "id" not in user:
        raise HTTPException(status_code=401, detail="Invalid initData: missing user id")

    return user


def current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    """FastAPI dependency that authenticates the caller via Telegram initData."""
    app_env = os.getenv("APP_ENV", "production").strip().lower()
    dev_user_id = os.getenv("DEV_USER_ID", "").strip()

    if not authorization:
        if app_env == "development" and dev_user_id:
            try:
                return {"id": int(dev_user_id), "first_name": "DevUser"}
            except ValueError:
                pass
        raise HTTPException(status_code=401, detail="Missing Authorization header")

    if not authorization.startswith("tma "):
        raise HTTPException(status_code=401, detail="Invalid Authorization scheme")

    init_data = authorization.removeprefix("tma ").strip()
    return validate_init_data(init_data, get_bot_token())


def is_super_admin_user(user_id: int, super_admins: list) -> bool:
    owner_id = get_owner_id()
    if owner_id and str(user_id) == owner_id:
        return True
    return any(str(a.get("id")) == str(user_id) for a in super_admins)


def is_owner_user(user_id: int) -> bool:
    owner_id = get_owner_id()
    return bool(owner_id and str(user_id) == owner_id)
