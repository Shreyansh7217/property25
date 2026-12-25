# 11 — Project Enquiry, Site Visit & Brochure Conversion

## Component: `src/components/projects/project-contact-panel.tsx`
- **4 Dedicated Real-Estate Intents:**
  1. `Enquire` (`BUY_ENQUIRY`)
  2. `Site Visit` (`SITE_VISIT_REQUEST`)
  3. `Callback` (`CALLBACK_REQUEST`)
  4. `Brochure` (`BROCHURE_REQUEST`)
- **Backend Contract Preserved 100%:** Submits directly to `POST /api/enquiries` with `{ projectId, fullName, email, phone, intent, message, timelineNote, preferredVisitAt, consentAccepted: true, idempotencyKey }`.
- **Prompt 19 Conversion Engineering Upgrades:**
  - **Synchronous `submitLockRef`:** Blocks double submission under rapid clicks/taps before React state flushes.
  - **Inline Field Validation (`aria-invalid` / `aria-describedby`):** Validates full name (≥ 2 chars), Indian 10-digit mobile (`^[6-9]\d{9}$`, stripping `+91`/`0` prefixes), valid email, required IST visit datetime on Site Visit tab, and explicit consent checkbox.
  - **5 One-Tap IST Quick Site Visit Slots:** `Tomorrow 11 AM`, `Tomorrow 4 PM`, `+2 Days 11 AM`, `Saturday 11 AM`, `Sunday 11 AM`, synced cleanly to `<input type="datetime-local">`.
  - **Error Recovery Preserving User Input:** API failures display a clear `role="alert"` banner while keeping every entered field intact.
  - **Honest Confirmation Panel (`#18794E`):** Displays enquiry reference ID, `"Site Visit Request Recorded"`, `"Status: Pending Developer Confirmation"`, deduplication status, and direct approved brochure access button when a brochure URL is published.
  - **Public Read-Only Lock Mode Preservation:** Respects `usePublicReadOnly()` and routes gracefully to `openLaunchRegistration()` when preview lock mode is active.
  - **Auto-Hiding Mobile Conversion Bar & Radix Bottom Sheet:** Sticky mobile bar (`safe-area-inset-bottom`) hides cleanly whenever the Radix bottom sheet (`88dvh`, drag handle, docked safe-area Submit button) is open.
