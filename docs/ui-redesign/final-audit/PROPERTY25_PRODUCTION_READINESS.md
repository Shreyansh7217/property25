# Property25 — Production readiness

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

## Decision: NOT READY FOR PRODUCTION

The front end passed its tests and has no known P0 defect. It is not certified, because four things that a paid marketplace depends on could not be confirmed here:

1. **Payment.** The Razorpay window was never opened. The rules behind it pass 101 tests with a simulated gateway.
2. **Delivery.** Real photo storage, email and OTP were not tried.
3. **Map.** The current tiles are not licensed for commercial traffic, and their drawing of India's borders is not confirmed as lawful.
4. **Photographs.** Nobody has recorded the right to use them.

Safari and Firefox were also not tested.

## What to do now

**The live site runs the older, committed code, which exposes some private data (F-02 to F-04).** So this build should not wait for everything above:

1. Put it on a preview deployment.
2. Run the [checklist](PROPERTY25_DEPLOYMENT_CHECKLIST.md): test payment, upload, email, iPhone and Android.
3. If those pass, replace the live version. It is safer than what is there now.
4. Settle the map provider and photo rights before advertising the site.

After steps 1–4 the decision becomes "ready with documented non-critical limitations".

## Evidence

| Check | Result |
|---|---|
| Unit, component and database tests | 1,173 pass, 0 fail, 3 skipped (they need a cloud database) |
| Type check and lint | clean |
| Production build, start and serving | pass |
| Browser checks | see [feature matrix](PROPERTY25_FEATURE_VERIFICATION_MATRIX.md) |
| Open P0 / P1 defects in the code | 0 / 0. Four P1 items wait for the owner or for outside services |
