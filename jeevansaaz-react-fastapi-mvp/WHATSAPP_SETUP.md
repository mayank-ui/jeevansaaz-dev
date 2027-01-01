# Jeevansaaz WhatsApp Cloud API setup

The backend now has a best-effort WhatsApp Cloud API template sender and webhook endpoints. It intentionally does not contain Meta credentials.

## Required Render environment variables

- `META_PHONE_NUMBER_ID`: Phone Number ID shown in Meta WhatsApp API Setup.
- `META_ACCESS_TOKEN`: A valid access token with `whatsapp_business_messaging` permission. Use a durable/system-user token for production.
- `META_VERIFY_TOKEN`: A long random string you choose; enter the same value in the Meta webhook configuration.
- `ADMIN_WHATSAPP_NUMBER`: Admin alert recipient in international format, digits only or with `+`.
- `WHATSAPP_CUSTOMER_TEMPLATE`: approved template name; default `booking_request_received`.
- `WHATSAPP_ADMIN_TEMPLATE`: approved template name; default `new_booking_alert`.
- `WHATSAPP_CONFIRMED_TEMPLATE`: approved template name; default `booking_confirmed`.
- `META_GRAPH_VERSION`: Graph API version enabled for the Meta app (default `v21.0`; update to the version currently shown in Meta).

Do not put any of these secrets in frontend `VITE_*` variables or commit them to Git.

## Message templates

Create and get approval for the following utility templates in WhatsApp Manager. The backend sends four body text parameters for the first two templates:

- `booking_request_received`: `Hello {{1}}, we received your {{2}} request for {{3}}. Reference: {{4}}. Our team will contact you shortly.`
- `new_booking_alert`: `New booking request from {{1}} for {{2}} at {{3}}. Reference: {{4}}.`
- `booking_confirmed`: `Hello {{1}}, your {{2}} session is confirmed for {{3}}. Jeevansaaz team.`

Use the same template names configured in environment variables. Template approval and language code must match the backend's `en` language setting.

## Webhook

Configure callback URL `https://YOUR-API-HOST/api/whatsapp/webhook` and the same `META_VERIFY_TOKEN`. Subscribe to the `messages` field. The current webhook acknowledges events; extend it with delivery-status persistence before relying on delivery analytics.

## Important

If Meta credentials or approved templates are missing, WhatsApp sending is skipped and booking creation still succeeds. Check Render logs during a controlled test. Never share access tokens in chat or screenshots.
