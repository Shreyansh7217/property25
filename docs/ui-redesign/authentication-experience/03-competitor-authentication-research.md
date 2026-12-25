# 03 — Competitor Authentication Research

**Research Protocol:** Audited public authentication UX patterns across leading global digital products and Indian real estate portals via web research and documented architectural references. Zero accounts were created and zero OTPs were triggered on competitor sites.

## 1. Benchmark Insights Synthesized

| Reference | Strength Analyzed | How Adapted for Property25 | What Was Rejected |
| --- | --- | --- | --- |
| **Stripe** | High-trust microcopy, crisp `420–440px` form width, password-manager-friendly `autocomplete`, clear inline error alerts without enumeration leaks. | Applied `max-w-[440px]` form container, `h-12` inputs, crisp `Alert tone="error"`, passphrase length meter (`X/12+ chars`), and salted `scrypt` security note. | Overly sterile grayscale styling lacking Property25 warmth. |
| **Airbnb** | Contextual deferred authentication dialogs/sheets explaining *why* sign-in is triggered (save home, enquire) and returning seamlessly to the property. | Built `ContextualAuthPrompt` (for `/login?redirectTo=...` and `reason=session_expired`) + reusable `AuthDialog` modal/sheet wired to Homepage Save & PDP Gallery Gate. | Passwordless OTP-only login (unsupported by Property25's email/password + Google backend). |
| **Linear & Notion** | Minimal distraction-free hierarchy, zero redundant stacked logos, calm visual transitions (`150ms`), clear keyboard focus states. | Eliminated triple stacked branding from baseline `/login` & `/broker/login` so desktop login fits comfortably above the fold. | Pure monochrome aesthetics that lose Property25's Burgundy Prime + Ivory Creme identity. |
| **Housing.com & NoBroker** | Mobile-first Indian phone ergonomics (`+91` awareness), clear Buyer vs Owner/Broker marketplace role framing, contextual property triggers. | Built `PhoneNumberInput` with `IN` badge & live `+91` normalization hint, transparent Broker (`₹25×min 5`) vs Self Owner (`₹99/30d`) cards, and 6-slot numeric OTP input with `one-time-code` autofill. | Aggressive upfront login walls blocking property browsing or misleading "free leads" claims. |
| **Property Finder & Zillow** | Commercial credibility, transparent legal links right inside signup consent, and clean recovery paths for expired sessions or restricted accounts. | Linked `Terms of Use` and `Privacy Policy` directly inside signup consent, and built `AccountStatusNotice` for `/account/access-review`, `/account/restricted`, and `/broker/status`. | Fake security seal icons or inflated member counts. |
