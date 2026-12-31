# Jeevansaaz — React + FastAPI MVP (Supabase-backed)

This build moves the application API from the Cloudflare Worker starter to Python FastAPI while retaining the existing Supabase project and its current tables (`services`, `service_prices`, `availability_slots`, `bookings`). The React homepage is based on the latest approved divine homepage build.

## Stack
- React + TypeScript + Vite frontend
- Python FastAPI backend
- Existing Supabase PostgreSQL via Supabase REST API (service-role key is server-side only)
- Cloudflare can continue handling DNS/SSL; frontend can be deployed to Cloudflare Pages and API to Render Free.

## Local run
1. Copy `.env.example` to `.env` and fill Supabase URL, service role key, admin email/password, and a random `ADMIN_JWT_SECRET` (32+ chars).
2. Run backend in one terminal:
   ```bash
   cd backend
   python -m venv .venv
   # Windows: .venv\Scripts\activate ; macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
3. Run frontend in another terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`; API docs at `http://localhost:8000/docs`.

## Deploy on free tiers
### API (Render)
- Create a new Web Service from this repository. Root directory: `backend`.
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Add environment variables from `.env.example`; set `FRONTEND_ORIGIN` to the exact Cloudflare Pages URL.
- Render free instances may sleep when idle and have cold starts/usage limits. This is suitable for early testing, not uptime guarantees.
### Frontend (Cloudflare Pages)
- Connect repository; root directory `frontend`.
- Build command `npm run build`; output directory `dist`.
- Add `VITE_API_URL` with the deployed Render API URL.
- Add the final Pages custom domain after domain purchase.

## What is wired in this MVP
- Public service list and pricing read from Supabase `services` + `service_prices`.
- Booking request insert into existing `bookings` table with pending/unpaid state.
- Admin password login using server-side environment secrets and signed 8-hour bearer token.
- Protected admin booking list and booking status update endpoint.
- Customer local time is converted to an ISO timestamp by the browser; the current database schema stores the requested date only.

## Important limitations (not yet live-payment production-ready)
- Payment checkout and webhook verification are not implemented; no payment is collected. Booking stays `unpaid`.
- Admin UI currently provides login and booking list; service/price/availability CRUD screens still need to be connected.
- Current booking request stores preferred date, not an allocated `availability_slots.slot_id`. Manual slot selection and double-booking prevention need the next implementation pass.
- Email and WhatsApp notifications are not configured.
- Admin login needs rate limiting, audit logs, password reset and stronger production hardening before launch.
- Verify Supabase RLS and service-role grants. Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend variables (`VITE_*`) or Git.

## Existing Supabase tables expected
The API expects the schema previously created for `services`, `service_prices`, `availability_slots`, and `bookings`. It does not create or modify tables automatically.
