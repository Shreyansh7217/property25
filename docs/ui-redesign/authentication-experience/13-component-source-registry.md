# 13 — Component Source Registry (Phase 26)

All Phase 26 components build exclusively on Property25's locked design tokens (`src/design-system/tokens.css`, `src/styles/globals.css`), Radix UI primitives, Lucide icons, and existing authentication/validation libraries (`zod`, `firebase` client SDK). Zero parallel auth libraries or UI kits were added.

## 1. Exact Adopted Open-Source References

| Primitive / Pattern | Source URL | Usage in Phase 26 |
| --- | --- | --- |
| **Radix UI Dialog (`@radix-ui/react-dialog`)** | https://www.radix-ui.com/primitives/docs/components/dialog | Accessible focus-trapped `AuthDialog` desktop modal & mobile sheet |
| **shadcn/ui Input, Button, Field, Alert, Dialog Patterns** | https://ui.shadcn.com/docs/components/input, https://ui.shadcn.com/docs/components/dialog, https://ui.shadcn.com/docs/components/input-otp | Customized `Input`, `Button`, `Field`/`InputGroup`, `Alert`, `OtpInputGroup` styled strictly with Property25 tokens |
| **WAI-ARIA Radio Group & Disclosure Patterns** | https://www.w3.org/WAI/ARIA/apg/patterns/radio/ | `Property Viewer`/`Property Lister` (`aria-pressed`), `Broker`/`Self Owner` (`role="radiogroup"`, `aria-checked`) |
| **Zod Schema Validation** | https://zod.dev/ | Preserved `loginSchema`, `registrationSchema`, `publicListingRegistrationSchema`, `safeRedirectPath`, `normalizePhoneNumber` |
| **Lucide React Iconography** | https://lucide.dev/icons | Contextual prompt icons, password toggle (`Eye`/`EyeOff`), phone (`Phone`), status icons (`AlertTriangle`, `ShieldAlert`, `CheckCircle2`) |

## 2. Production Components Created or Refined in Phase 26

| Component / File | Action | Purpose |
| --- | --- | --- |
| `src/components/auth/auth-layout.tsx` | **Created** | `AuthPageLayout` (split & centered), `AuthBrandPanel`, `resolveContextualAuthPrompt`, `ContextualAuthPrompt`, `AccountStatusNotice` |
| `src/components/auth/auth-inputs.tsx` | **Created** | `PhoneNumberInput` (`IN` badge + `+91` hint), `PasswordInputField` (`aria-pressed` toggle + `X/12+ chars` meter), `maskPhoneNumber` |
| `src/components/auth/auth-dialog.tsx` | **Created** | Responsive 464px desktop modal / mobile sheet wrapping `AuthFlowForm` with contextual prompts |
| `src/components/auth/auth-screen.tsx` | **Refined** | Integrates `AuthPageLayout`, `AuthBrandPanel`, and serializable `ContextualAuthPrompt` |
| `src/components/auth/auth-flow-form.tsx` | **Refined** | Non-color selection cues, `PhoneNumberInput`, `PasswordInputField`, clickable Terms/Privacy links, `startNavigationProgress()`, compact modal mode |
| `src/components/auth/phone-completion.tsx` | **Rebuilt** | 6-slot `OtpInputGroup`, masked phone destination, wall-clock 60s resend countdown, stale-challenge guard, Change number flow |
| `src/components/auth/broker-application-form.tsx` | **Refined** | Uses `AccountStatusNotice`, `Alert`, and `h-12` controls |
| `src/app/(public)/broker/login/page.tsx`, `onboarding/page.tsx`, `status/page.tsx`, `complete-profile/page.tsx`, `account/access-review/page.tsx`, `account/restricted/page.tsx` | **Refined** | Unified Property25 layouts, deduplicated metadata titles, branded status cards |
| `src/components/home/curated-properties-explorer.tsx`, `src/components/property/detail/property-media-showcase.tsx` | **Refined** | Lazy-loaded (`next/dynamic`) progressive-enhancement `AuthDialog` triggers |
