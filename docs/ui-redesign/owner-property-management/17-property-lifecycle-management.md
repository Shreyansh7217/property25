# 17 — Property Lifecycle Management & Safety Controls

Centralized in `src/components/owner/owner-property-lifecycle.ts` and wired into both `OwnerPropertiesWorkspace` and `OwnerPropertyCockpit`.

- **Permitted-Only Action Rendering:** Every card contextual menu and cockpit toolbar dynamically filters actions against exact backend transitions (`SUBMIT`, `RESUBMIT`, `PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `REOPEN_DRAFT`, `ARCHIVE`).
- **Accessible `AlertDialog` Confirmations:** Visibility-altering and slot-releasing actions (`PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `ARCHIVE`) require explicit modal confirmation naming the property and explaining consequences:
  - `PAUSE`: Temporarily hides from public discovery while preserving enquiries & history.
  - `MARK_SOLD` / `MARK_RENTED`: Hides from public discovery, preserves enquiry history, and explicitly notes Self-Owner 30-day listing slot release (`releaseOwnerEntitlement()`).
  - `ARCHIVE`: Archives listing, preserves enquiry & payment history (never destroys audit records), and releases an active owner slot.
- **No Fabricated Hard Delete or Duplication:** Permanent hard delete and property duplication are not supported by owner APIs and are intentionally excluded from menus.
