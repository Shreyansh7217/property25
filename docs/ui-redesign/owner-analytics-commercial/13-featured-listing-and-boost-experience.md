# 13 — Featured Listing & Boost Experience (Honest Availability Architecture)

**Status:** Backend `advertisement_management` and `payments_and_checkout` (`BE-09`) remain hard-locked (`IN_DEVELOPMENT`) in `src/modules/billing/rollout-gate.ts`.

## Implemented Production Behavior

1. **Zero Deceptive Upsells:** No fake "Boost Listing Now", no fabricated "Featured for ₹499" cards, and no unbacked countdown banners appear anywhere in `/dashboard/owner/*`.
2. **Clear Owner Transparency (`src/components/broker/listing-payment-history.tsx`):** Inside the `workspace === "owner"` billing overview, an explicit **Promotions & Featured Placement** notice explains:
   > *"Paid featured boosts, spotlight packages, and platform wallet credits are currently not enabled for individual owner accounts. All approved listings appear cleanly in organic marketplace search."*
3. **Organic Visibility Guidance:** Owners seeking higher buyer engagement are directed to real, high-impact actions supported today: adding daytime photographs, keeping pricing realistic via Property Tools, responding quickly in Buyer Enquiries, and renewing expiring listings before visibility lapses.
4. **Future Readiness:** Once backend `BE-09` promotion SKUs, moderation rules, and Razorpay promotion order endpoints pass production rollout, the owner payments page grid (`lg:col-span-4`) can swap cleanly to live server-fetched promotion offerings without architectural rework.
