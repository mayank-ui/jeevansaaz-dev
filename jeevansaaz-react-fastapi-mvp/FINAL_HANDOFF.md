# Jeevansaaz platform update — handoff

## Included in this source update
- New approved saree portrait in hero and new tarot-reading studio photo in the About section.
- Dynamic service cards sourced from `/api/services` (admin-managed active services and pricing).
- Expanded responsive reading cards and premium hover/scroll-friendly visual treatment.
- Interactive free tarot experience hub: Yes/No, Three Card, Love, Career and 12-month spreads; 78-card reference library; private on-device journal; share action; energy/intention prompt.
- Three-card inspired plum/gold favicon and brand mark.
- Premium admin login and dashboard layout with overview, services/pricing, availability, bookings and business settings.
- Payment is clearly labelled coming soon; no fake payment success or paid booking state is created.
- Optional Meta WhatsApp Cloud API template sender and webhook verification endpoints in FastAPI.

## Important activation requirements
The WhatsApp code is prepared but cannot send real messages until the Meta app's Phone Number ID, durable access token, webhook verification token, admin destination number and approved message templates are configured in the backend host. See `WHATSAPP_SETUP.md`. Do not paste tokens into frontend environment variables or chat.

Payment gateway is intentionally not activated. The booking request response says online payment is coming soon and the team will contact the customer for an alternative method.

## Verification performed
- TypeScript project check (`tsc -b`) completed successfully.
- Python backend syntax check (`py_compile`) completed successfully.
- Vite production bundle was not verified in this environment because the uploaded Windows `node_modules` did not contain the Linux Rollup optional binary; use `npm ci && npm run build` in the frontend folder in a clean environment.
- Supabase schema, live credentials, Meta account eligibility/templates, real WhatsApp delivery and live booking/payment behaviour have not been remotely tested.

## Deployment
Frontend Cloudflare Pages root: `jeevansaaz-react-fastapi-mvp/frontend` (adjust to extracted folder nesting if needed). Build command: `npm ci && npm run build`; output: `dist`.
Backend Render root: `jeevansaaz-react-fastapi-mvp/backend`; start command should remain the existing configured Uvicorn command. Add the environment variables listed in `backend/.env.example` and `WHATSAPP_SETUP.md` in Render, not in Git.
