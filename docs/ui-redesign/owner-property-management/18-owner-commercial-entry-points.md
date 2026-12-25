# 18 — Owner Commercial Entry Points (`₹99` New / `₹149` Renewal)

Preserved 100% of existing Self-Owner commercial rules (`src/modules/listing-payments/owner-entitlement.ts`) without introducing new paid plans or leaking broker `₹25` batch pricing into owner property management:

- **Real Expiry Surface (`evaluateListingExpiry`):** Displays exact visibility end date (`Visible until ...`), amber warning within 7 days (`Expires on 22 Dec 2026 (6d left)`), or expired indicator strictly from real `expiresAt` / `EXPIRED` state — zero fake countdown timers.
- **Direct Renewal Entry Points:** `OwnerPropertyCard` contextual menu and `OwnerPropertyCockpit` action bar expose `Renew 30 Days (₹149)` linking directly to `/dashboard/owner/listing-checkout?renew=${property.id}` when applicable (`ACTIVE` with `expiresAt` or `EXPIRED`).
- **Slot Release Transparency:** `AlertDialog` confirmations for `Mark as Sold`, `Mark as Rented`, and `Archive Listing` clearly inform owners that closing/archiving releases their active Self-Owner listing slot.
- **No Unverified Promotion Claims:** Does not display unbacked featured boosts or visibility guarantees. Detailed owner commercial & analytics refinement occurs in Prompt 39.
