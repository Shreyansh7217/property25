# 08 — Signup Implementation (`/register`)

**Files Modified:** `src/components/auth/auth-screen.tsx`, `src/components/auth/auth-flow-form.tsx`, `src/components/auth/auth-inputs.tsx`

## 1. Progressive Information Hierarchy

Registration avoids presenting a 50-field form upfront by adapting dynamically to the user's selected role:
1. **Tier 1 — Audience Entry (`Property Viewer` vs `Property Lister`):**
   - `Property Viewer` automatically sets `accountType: "BUYER"` and shows only personal fields (`Full name`, `Email address`, `Mobile number`, optional `Preferred city`, `Password` + `Confirm password`, required Terms/Privacy consent). Zero broker or builder business fields appear.
   - `Property Lister` reveals Tier 2 (`radiogroup`) with transparent listing plan cards:
     - **Broker:** `₹25 each · minimum 5 · 30 days` -> reveals compact Ivory-tinted `Broker Business Details` panel (`Agency name`, required `Work city`, optional `Business email`, optional `Business phone`, optional `RERA registration number`).
     - **Self Owner:** `Your property · ₹99 for 30 days` -> reveals optional `Preferred city` only (zero business KYC fields).
   - `BUILDER` remains supported when entered via `?accountType=BUILDER`, surfacing its exact required organization fields.
2. **Passphrase Guidance & Controls:**
   - `PasswordInputField` displays live monospace character progress (`0/12+ chars` turning semantic green at `>= 12`) matching backend `passwordSchema` (`>= 12` non-space characters) without blocking paste or password managers.
3. **Consent & Legal Links:**
   - Checkbox remains unchecked by default (`termsAccepted = false`) and requires explicit opt-in.
   - `Terms of Use` (`/terms-and-conditions`) and `Privacy Policy` (`/privacy-policy`) open in new tabs (`target="_blank" rel="noopener noreferrer"`) so users can inspect policies without losing typed registration fields.
   - Explicit privacy footnote preserves the exact disclosure that phone numbers do not grant marketing consent or share details with advertisers.
4. **Honest Post-Registration Verification Feedback:**
   - Preserves `POST /api/auth/register` delivery status handling (`sent`, `dev_capture`, or unconfigured email notice) without faking email delivery or immediate login.
