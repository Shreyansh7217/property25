# Email, SMS & WhatsApp Provider Setup

## 1. Environment Variables (`.env`)

```bash
# Transactional Email (Resend or Local Development Capture)
EMAIL_PROVIDER="resend"
RESEND_API_KEY="re_your_api_key"
EMAIL_FROM="BhumiSetu Notifications <notifications@bhumisetu.in>"
EMAIL_REPLY_TO="support@bhumisetu.in"
AUTH_DEV_MAIL_CAPTURE="true"

# Optional SMS Provider (MSG91 India DLT or Twilio)
MSG91_AUTH_KEY=""
MSG91_SENDER_ID="BHUMIS"
MSG91_DLT_ENTITY_ID=""
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_FROM_NUMBER=""

# Optional Meta WhatsApp Cloud API
WHATSAPP_CLOUD_ACCESS_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_WEBHOOK_VERIFY_TOKEN=""
WHATSAPP_APP_SECRET=""
```

## 2. Truthful Provider Status & Demo Safeguards

- **Email**: When `AUTH_DEV_MAIL_CAPTURE=true` in development and `RESEND_API_KEY` is unset, `getNotificationProvidersHealth()` truthfully reports `DEV_CAPTURE` (messages are written to `.local-mail/` and marked `DEV_CAPTURED` in `NotificationOutboxEvent`). When `RESEND_API_KEY` and `EMAIL_FROM` are set with `EMAIL_PROVIDER=resend`, live Resend delivery is active.
- **SMS & WhatsApp**: When `MSG91_*` / `TWILIO_*` or `WHATSAPP_*` credentials are unset in `.env`, the admin dashboard truthfully displays `NOT_CONFIGURED` and never fabricates live delivery success.
- **Demo Contact Isolation**: `isDemoOrReservedRecipient()` blocks real external dispatches to `@avenueindia.local`, `@bhumisetu.local`, `@example.com`, `+91900000xxxx`, and `isDemo = true` records, recording `status = "SIMULATED"` (`providerName = "demo-sandbox-guard"`).
