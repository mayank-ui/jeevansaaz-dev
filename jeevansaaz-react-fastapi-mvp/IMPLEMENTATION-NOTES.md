# Jeevansaaz update notes

## Included in this update
- Restored more generous desktop and mobile section spacing/heights in the existing editorial homepage.
- Added a 30/60-minute (or admin-configured duration) selector to the booking form.
- Booking requests now send the selected `duration_minutes` to the API.
- Backend now selects the exact active service price for the requested duration and currency rather than silently using the first configured price.
- Booking confirmation copy now clearly explains the manual availability-confirmation step and that a secure payment link will be shared after the slot is confirmed.
- Removed the generated Meta webhook verification token from `.env.example`; use a private token in the hosting environment only.

## Payment gateway status
The current code remains in manual-payment mode. It records the selected service, duration, currency and amount and does not mark a booking as paid. No gateway credentials, merchant account, checkout endpoint or verified payment webhook are present yet. Once a gateway account is approved, implement its server-side order creation and signature-verified webhook before enabling live payment. Do not mark bookings paid from a browser redirect.

## Deployment
- Frontend: install dependencies from `frontend/package-lock.json`, then run `npm run build`.
- Backend: deploy the `backend` directory using its existing Dockerfile/requirements.
- Keep `.env` and all production secrets out of Git. Configure them in the hosting provider's environment settings.
- The archive intentionally excludes `node_modules`, generated `dist`, and Python bytecode; they should be regenerated during build/deploy.

## Verification limitation
TypeScript project compilation (`tsc -b`) passed in the supplied environment. Vite bundling could not be completed here because the uploaded `node_modules` is missing Rollup's Linux optional native package. Reinstalling dependencies from the lockfile on the deployment/build machine should restore the bundler dependency.
