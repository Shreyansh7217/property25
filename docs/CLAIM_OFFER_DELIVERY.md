# Claim offer delivery

Clicking **Claim My ₹25 Offer** submits the popup to `POST /api/launch-waitlist`. A successful response requires an acknowledged database write. The lead stores the full name, normalized Indian mobile number, property count, profession, city, offer price, consent text and time, campaign, landing page and UTM values. The same mobile number updates the existing lead without resetting the team's status or notes.

Administrators can find claims at `/admin/leads/early-access`. This page refreshes every 15 seconds while visible, refreshes when the window regains focus, supports manual refresh and CSV export, and exposes the saved campaign and consent details under **View submitted details**.

Each submission queues an email with all the details for active administrators. Optional additional team inboxes go in the server-only `EARLY_ACCESS_NOTIFICATION_EMAILS` variable, separated by commas. Duplicate addresses receive one email per submission. Existing notification preferences and demo-recipient safeguards apply.

Configure live email on the deployment server:

```dotenv
EMAIL_PROVIDER=brevo
EMAIL_FROM="Property25 <claims@your-verified-domain.example>"
BREVO_API_KEY=your-server-side-brevo-api-key
EARLY_ACCESS_NOTIFICATION_EMAILS=team@your-domain.example
AUTH_DEV_MAIL_CAPTURE=false
```

Use a Brevo-verified sender and keep the API key in the deployment's secret settings. The existing `BREVO_API_KEY` used for SMS can also authorize transactional email; `EMAIL_FROM` is an email sender, separate from `BREVO_SMS_SENDER`. Use a Brevo API key rather than an SMTP password. `NEXT_PUBLIC_APP_URL` must point to the deployed site so email links open its dashboard. No email credentials are sent to the browser. The transport follows [Brevo's transactional email API](https://developers.brevo.com/reference/send-transac-email).

If Brevo returns HTTP 401 with an unrecognized IP message, authorize the caller's outbound IP under Brevo **Settings → Security → Authorized IPs**. An IP rejection alone does not mean the API key is invalid. Local capture remains active when `AUTH_DEV_MAIL_CAPTURE=true` in development; set it to `false` when the sender and provider access are ready for live delivery.

Email delivery starts after the claim response and processes only that submission's queued messages. Delivery outcomes are recorded in the notification outbox, and failed provider deliveries remain available to the existing notification worker for retry. `/api/notifications/process` is already scheduled daily in `vercel.json`; a more frequent authorized worker can reduce retry delays. Email failure does not discard the saved claim. The admin page distinguishes live email, local capture and an unconfigured provider.

For local acceptance testing, run `npx tsx scripts/claim-offer-test-server.ts`. This starts a disposable MongoDB database and the app at `http://127.0.0.1:3100`, enables local mail capture, and creates an admin session in the ignored `.hercules/cache/claim-admin-auth.json` file. It overrides live email credentials for this test process. Stop the server with Ctrl+C when finished.

Run `.hercules/cases/claim-offer-delivery.json` as a guest, followed by `.hercules/cases/claim-offer-admin-record.json` as the admin. The first case fills every field and checks the captured email at `/dev-mail`; the second verifies the saved admin record and campaign metadata. Admins bypass the public claim popup. Never use a live email provider for these cases.
