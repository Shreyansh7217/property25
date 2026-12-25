# 06 — Enquiry Form Architecture, Validation & State Machine

## Unified `<form>` + Sticky Footer Pattern
Inside `src/components/property/detail/property-contact-modal.tsx`, both the scrollable field region (`min-h-0 flex-1 overflow-y-auto`) and the sticky bottom footer live directly inside `<form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">`. This guarantees native `Enter`-key submission and full compatibility across Chrome, Safari, Firefox, mobile WebViews, and JSDOM without external `form="id"` attribute hacks.

## Explicit Submission State Machine
```
IDLE ──▶ VALIDATING ──▶ VALIDATION_ERROR (inline field errors + focus first invalid)
              │
              ▼
         SUBMITTING (synchronous submitLockRef + idempotencyKey + aria-busy)
              │
      ┌───────┼──────────────┬───────────────────┐
      ▼       ▼              ▼                   ▼
   SUCCESS  NETWORK_ERROR  SERVER_ERROR   ACCESS_RESTRICTED
```
- **Stale Property Guard (`activePropertyIdRef`):** Ignores out-of-flight responses if the user navigated to a different property before resolution.
- **Duplicate Submit Guard (`submitLockRef`):** Synchronous ref lock prevents rapid double-clicks from dispatching duplicate `/api/enquiries` requests; stable `idempotencyKey` preserved across retries for the same submission attempt.
- **User Input Preservation:** On `NETWORK_ERROR` or `SERVER_ERROR` (e.g., HTTP `500`), every typed field value (`name`, `phone`, `email`, `message`, `visitDate`, `visitSlot`, consents) is strictly preserved (`namePreservedAfterError: "Aarav Sharma"` verified in Playwright), and the error banner (`data-testid="enquiry-error-state"`, `role="alert"`) renders inside the sticky footer immediately above the submit button (`errorVisibleInViewport: true`).

## Client-Side Field Validation Rules
1. **Full Name (`name`):** Required, trimmed length ≥ 2 characters.
2. **Indian Mobile (`phone`):** Accepts pasted spaces, hyphens, or `+91` / `0` prefixes; validates 10-digit Indian mobile starting with `6–9`.
3. **Email (`email`):** Optional where backend allows; when provided, validated against RFC-practical email format.
4. **Site Visit Date (`visitDate`, `SITE_VISIT_REQUEST` only):** Required; validated against current **IST (`Asia/Kolkata`)** calendar date so past dates are rejected cleanly.
5. **Consent Checkbox (`consentAccepted`):** Mandatory explicit opt-in (`aria-invalid` + linked `aria-describedby` error text).
6. **Bug Fixed During Testing:** Removed `submissionState` from the open-reset `useEffect` dependency array so transitioning into `VALIDATION_ERROR` never clears `fieldErrors`.

## Visual Proof
- `docs/ui-redesign/property-details-final/screenshots/final/desktop-form-validation.png`
- `docs/ui-redesign/property-details-final/screenshots/final/desktop-submission-loading.png`
- `docs/ui-redesign/property-details-final/screenshots/final/desktop-error-recovery.png`
- `docs/ui-redesign/property-details-final/screenshots/final/desktop-success-confirmation.png`
