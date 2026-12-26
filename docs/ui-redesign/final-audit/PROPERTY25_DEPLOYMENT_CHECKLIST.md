# Property25 — Deployment checklist

For whoever deploys. Tick each line; stop at the first one that fails.

## Before

- [ ] Review the uncommitted changes and commit them on a branch. **Leave out personal project folders in the repository root.**
- [ ] Use Node 22, as `package.json` asks. The tests here ran on Node 20.
- [ ] `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
- [ ] Take a database backup. No schema change is needed.
- [ ] Choose a licensed map provider with an India-compliant border style, and set the `NEXT_PUBLIC_MAP_*` values.
- [ ] Confirm the rights to the photographs in `public/images/`.
- [ ] Check that these are set: database, `AUTH_SECRET`, Razorpay keys and webhook secret, email provider, media storage, `CRM_CRON_SECRET`, `NEXT_PUBLIC_APP_URL`.

## On a preview deployment

- [ ] Open home, search, a property, a project, a city, `/saved`, `/compare` and the posting form.
- [ ] With **Razorpay test keys**: pay for one listing, cancel one payment, and confirm the webhook arrives.
- [ ] Upload a photo, submit a listing, approve it as admin, and see it in public.
- [ ] Send one enquiry to yourself. Check the email, the lead, and My Enquiries.
- [ ] Repeat the main steps on an iPhone (Safari), an Android phone and Firefox.
- [ ] Watch the browser console for content-policy reports for a few days. Then consider `CSP_ENFORCE=true`.

## After

- [ ] In the admin, edit saved page text that still says "verified" about listings or advertisers.
- [ ] Correct the listing whose advertiser is shown under an old brand name.
- [ ] Submit the sitemap in Search Console.
- [ ] Watch errors, and real-visitor speed (LCP, INP, CLS), for a week.

## Undo

Redeploy the previous version from the hosting dashboard. No data has to be converted back. Saved lists on visitors' devices are ignored by the old version.
