# Jeevansaaz — React + FastAPI Admin MVP

This update adds an admin workspace at `/admin` with login, overview metrics, service creation/activation, INR/USD pricing, manual availability slots, booking status actions, and business contact settings display. The existing React customer website and Supabase project are retained.

## Deploy the update to the existing GitHub repository
1. Extract this ZIP.
2. Copy the contents of `jeevansaaz-react-fastapi-mvp/` over the matching project folder in your local Git repository. Do not replace `.git`.
3. Review changes, then run `git add .`, `git commit -m "Add Jeevansaaz admin management"`, and `git push`.
4. Render should redeploy the backend from the existing repository. Confirm the service's Root Directory points to the folder containing `backend/` (in the current repository layout it may be `jeevansaaz-react-fastapi-mvp/backend`).
5. Cloudflare Pages should rebuild the frontend from its configured frontend root. The admin UI is available at `/admin` (or `/admin/`).

## Environment variables
Backend (Render):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_JWT_SECRET` (32+ random characters)
- `FRONTEND_ORIGIN` (exact Cloudflare Pages origin; comma-separated origins are accepted)
- Optional: `WHATSAPP_NUMBER` (defaults to the provided Jeevansaaz Business contact number), `BUSINESS_EMAIL`

Frontend (Cloudflare Pages):
- `VITE_API_URL=https://jeevansaaz-dev.onrender.com` (use the actual Render service URL)

## Important limitations
- Payment checkout/webhooks are not implemented. Booking requests remain unpaid; never mark a booking paid manually as proof of payment.
- WhatsApp Business number is shown as contact configuration only. Automated messages require Meta WhatsApp Cloud API credentials and approved templates where applicable.
- The settings screen currently displays backend environment-configured contact values; change `WHATSAPP_NUMBER` / `BUSINESS_EMAIL` in Render and redeploy. It does not yet persist settings from the browser.
- Availability slots are managed in the admin UI, but customer booking currently still submits a preferred date rather than reserving a specific slot. Slot locking/double-booking prevention is a subsequent required change before taking live appointments.
- Verify database columns and permissions against the live Supabase schema. The API expects `services` columns `id,slug,name,description,active,created_at`; `service_prices` columns `id,service_id,duration_minutes,currency,amount_minor,active`; `availability_slots` columns `id,starts_at,ends_at,timezone,is_available`; and the existing booking columns used by the current API.
- Free Render services may sleep when idle and are not an uptime guarantee.
- Admin auth is a simple environment-secret login with signed 8-hour bearer token. Add rate limiting, audit logging and further hardening before handling substantial customer data.

## Local development
Backend: `cd backend`, create/activate a venv, `pip install -r requirements.txt`, then `uvicorn app.main:app --reload --port 8000`.
Frontend: `cd frontend`, `npm install`, then `npm run dev`.


## Approved website design and deployment

The public React experience follows the approved Jeevansaaz editorial direction: midnight mauve hero, Dr. Shalini's red-saree portrait, three reading categories, Card of the Day, Pick a Card, guide introduction and dark footer. The admin dashboard is served separately at `/admin` and `/admin/` from the same Vite build.

### Cloudflare Pages settings

- Production branch: `main`
- Root directory: `jeevansaaz-react-fastapi-mvp/frontend` (if this folder is the repository root, use `frontend`)
- Build command: `npm run build`
- Build output directory: `dist`
- Build environment variable: `VITE_API_URL=https://jeevansaaz-dev.onrender.com` (replace only if the Render service URL changes)

### Render environment

Set `FRONTEND_ORIGIN` to `https://jeevansaaz-dev.pages.dev`. The backend also explicitly allows the current Pages and legacy Worker origins plus localhost for development. Keep Supabase service-role key, admin password and JWT secret only in Render environment variables; never put them in frontend files or Git.

### First admin setup

Open `https://jeevansaaz-dev.pages.dev/admin`. Sign in using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured privately in Render. Create the three reading services and add their INR/USD prices in Services & pricing. Until service records and prices are configured, the public booking request cannot be completed against Supabase.

### Current integration boundary

Booking requests are recorded as pending/unpaid. Payment gateway verification, automated WhatsApp delivery and email delivery are not enabled in this package. Do not represent a request as a confirmed or paid appointment until those integrations are implemented and verified.
