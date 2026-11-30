# BarberHub Live Uz

Telegram Mini App & SaaS platform for barbershop discovery, real-time slot booking, and barber queue management in Uzbekistan (`uz` / `ru` / `en`).

---

## Implemented Features

- **Client Flow (Direct Catalog Entry):** Search and filter barbers by nearest GPS/district, top-rated, open today, or favorites.
- **Real-Time Booking Engine (`Asia/Tashkent` UTC+5):** 15-minute slot grid (`GET /api/barbers/{id}/availability`) respecting service duration, lunch breaks, days off, minimum lead time (`MIN_LEAD_MIN`), and atomic double-booking protection (`409 Conflict`). Supports 2-person (`is_multi_person`) atomic bookings, rescheduling, and cancellation (`CANCEL_MIN_HOURS=2`).
- **Barber Dashboard (`src/features/admin/`):** Live queue management (`pending -> accepted -> in_progress -> completed / no_show / cancelled`), one-tap client call, manual reminders, schedule/break configuration, services & gallery management.
- **Super Admin Dashboard (`src/features/super-admin/`):** Platform KPIs, barber subscription & promotion management (with audited manual grants), platform settings, and rate-limited Telegram broadcasts (`bot_users` active opt-in/out via `/start` and `/stop`).
- **Telegram Bot (`aiogram 3`):** Webhook (`POST /telegram/webhook` with `X-Telegram-Bot-Api-Secret-Token`) in production or polling (`BOT_MODE=polling`) in local dev; HTML-escaped notifications; owner-verified inline callbacks (`AptAction`); Telegram Stars (`XTR`) invoice & payment handlers.
- **Monetization & AI Advisor:**
  - Honest ratings computed strictly from real client reviews (`None` / `"New"` for new barbers).
  - Promoted placement (`is_promoted`, `promoted_until`) activated only via verified payment (Telegram Stars, Click/Payme webhook skeletons, or audited Super Admin grant) with daily expiry.
  - Optional Gemini Flash face-shape advisor (`x-goog-api-key` header, `httpx.AsyncClient`, strict JSON validation, returns `503` when unconfigured; manual face-shape picker fallback).

---

## Architecture

```mermaid
flowchart LR
    TG["Telegram WebApp (React 18 + Vite 6 + HashRouter)"] -->|"Authorization: tma <initData>"| API["FastAPI (backend/main.py)"]
    TG_BOT["Telegram Bot API"] -->|"POST /telegram/webhook"| API
    API -->|"SQLAlchemy 2.0 Async"| DB[("PostgreSQL / SQLite")]
    API -->|"httpx AsyncClient"| GEMINI["Gemini Flash API (Optional)"]
    API -->|"aiogram 3 Bot"| TG_BOT
    API -->|"Eskiz SMS (no tg_id fallback)"| SMS["Eskiz.uz"]
```

---

## Security Model

1. **Telegram `initData` HMAC-SHA256 Verification (`backend/auth.py`):** Every authenticated endpoint validates `Authorization: tma <initData>` against `BOT_TOKEN` using `WebAppData` HMAC and rejects expired `auth_date` (> 1 hour) with `401`.
2. **Role & Ownership Enforcement:** Barbers can only modify their own profile, schedule, and appointments; clients can only read, reschedule, cancel, or review their own appointments. Super Admin routes verify `OWNER_ID` env var and the `admins` DB table (`403` otherwise).
3. **No Card Storage:** Bank card linking endpoints and client-side card inputs have been removed.
4. **HTML Escaping:** All user-supplied strings in Telegram HTML messages are escaped via `html.escape()`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default / Example |
|---|---|---|
| `BOT_TOKEN` | Telegram bot token from `@BotFather` | Required in prod |
| `WEBAPP_URL` | Deployed frontend URL | `https://your-mini-app-domain.com` |
| `OWNER_ID` | Comma-separated owner Telegram IDs | `123456789` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173` |
| `DATABASE_URL` | Async SQLAlchemy URL (`sqlite+aiosqlite` or `postgresql+asyncpg`) | `sqlite+aiosqlite:///./barberhub.db` |
| `APP_ENV` | `production`, `development`, or `test` | `production` |
| `DEV_USER_ID` | Local dev bypass ID (ignored in `production`) | Empty |
| `APP_TZ` | Local business timezone | `Asia/Tashkent` |
| `SLOT_STEP_MIN` | Availability grid step in minutes | `15` |
| `MIN_LEAD_MIN` | Minimum booking lead time in minutes | `15` |
| `CANCEL_MIN_HOURS` | Client cancel/reschedule cutoff (hours) | `2` |
| `RUN_BACKGROUND_WORKERS` | Enable reminder & expiry loop (`true` on 1 worker) | `false` |
| `BOT_MODE` | `webhook` (prod) or `polling` (local dev) | `webhook` |
| `WEBHOOK_SECRET` | Secret token verified on `POST /telegram/webhook` | Required for webhook |
| `GEMINI_API_KEY` | Gemini API key (returns `503` if unset) | Optional |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.8-flash` |
| `CLICK_MERCHANT_ID` / `CLICK_SERVICE_ID` / `CLICK_SECRET_KEY` | Click merchant credentials | Optional |
| `PAYME_MERCHANT_ID` / `PAYME_SECRET_KEY` | Payme merchant credentials | Optional |
| `ESKIZ_EMAIL` / `ESKIZ_PASSWORD` | Eskiz SMS gateway credentials | Optional |

### Frontend (`frontend/.env`)

| Variable | Description | Default / Example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL (required for `vite build`) | `http://localhost:8000/api` |
| `VITE_USE_MOCKS` | Enable dev-only `src/mocks/mockBarbers.js` (`DEV` only) | `false` |
| `VITE_BOT_USERNAME` | Telegram bot username without `@` | `BarberHubLiveUzBot` |

---

## Quick Start (< 10 Minutes)

### Option 1: Docker Compose (PostgreSQL + FastAPI)

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your BOT_TOKEN and OWNER_ID
docker compose up --build -d
docker compose exec api python -m scripts.seed
```

Frontend:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

### Option 2: Local Python + Vite

```bash
# Backend (Python 3.13)
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m scripts.seed
uvicorn main:app --reload --port 8000

# Frontend (Node 20+)
cd frontend
npm ci
npm run dev
```

Windows helper `.bat` scripts are located under `scripts/`.

---

## Deployment Guide

1. **Backend (Railway / Render + PostgreSQL):**
   - Set `DATABASE_URL=postgresql+asyncpg://...`, `APP_ENV=production`, `BOT_TOKEN`, `OWNER_ID`, `CORS_ORIGINS`, `BOT_MODE=webhook`, `WEBHOOK_SECRET`, and `RUN_BACKGROUND_WORKERS=true` (on a single instance).
   - Run `alembic upgrade head` on release.
   - Register the Telegram webhook once:
     ```bash
     curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
       -H "Content-Type: application/json" \
       -d '{"url":"https://<backend-domain>/telegram/webhook","secret_token":"<WEBHOOK_SECRET>"}'
     ```
2. **Frontend (Vercel):**
   - Root directory: `frontend`, build command: `npm run build`, output directory: `dist` (`frontend/vercel.json` handles SPA rewrites and immutable asset caching).
   - Set `VITE_API_URL=https://<backend-domain>/api` in Vercel environment variables.

---

## API Overview

- `GET /api/barbers` — Public barber catalog (promoted first, then real review average).
- `GET /api/barbers/{id}/availability?date=YYYY-MM-DD&service_id=...` — Real-time slot availability.
- `POST /api/appointments` — Atomic booking creation (`201` / `409`).
- `PATCH /api/appointments/{id}/reschedule` & `PATCH /api/appointments/{id}/cancel` — Client/owner updates with 2-hour cutoff.
- `GET /api/appointments/client` & `GET /api/admin/appointments` — Authenticated client & barber views.
- `POST /api/payments` & `POST /api/payments/webhook/{click,payme}` — Payment creation & signed webhook verification.
- `POST /api/ai/hairstyle-advisor` — Face-shape advisor (`503` if unconfigured, manual shape mode supported).
- `POST /telegram/webhook` — Telegram Bot webhook entrypoint.

---

## Testing & CI

```bash
# Backend lint & tests
cd backend
ruff check . --config ruff.toml
pytest tests/ -v

# Frontend lint, unit tests, and production build
cd frontend
npm run lint
npm test
VITE_API_URL=http://localhost:8000/api npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) runs both `backend` (`ruff`, `pytest`) and `frontend` (`npm ci`, `lint`, `test`, `build`) on every push and pull request to `main`.

---

## Screenshots

Place mobile (`390x844`) screenshots in `docs/screenshots/`:
- `docs/screenshots/catalog.png`
- `docs/screenshots/datetime.png`
- `docs/screenshots/confirm.png`
- `docs/screenshots/admin.png`

---

## Known Limitations & Roadmap

- **Click & Payme Webhooks:** Signature verification is implemented; merchant-specific `Prepare`/`CheckPerformTransaction` error codes must be finalized with live merchant credentials before enabling in production.
- **Large Broadcasts:** Super Admin broadcasts throttle at ~25 msg/s inline; for >1,000 active bot users, offload to a dedicated task queue (`arq`/`celery`).
- **E2E Browser Tests:** Unit/integration tests cover backend and key React screens; Playwright E2E and Lighthouse CI can be added next.
