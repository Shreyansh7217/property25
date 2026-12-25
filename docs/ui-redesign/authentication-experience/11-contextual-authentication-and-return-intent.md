# 11 — Contextual Authentication & Return-to-Intent Architecture

**Files Created / Modified:**
- `src/components/auth/auth-layout.tsx` (`resolveContextualAuthPrompt`, `ContextualAuthPrompt`)
- `src/components/auth/auth-dialog.tsx` (`AuthDialog`)
- `src/components/home/curated-properties-explorer.tsx` (Homepage Save trigger -> `AuthDialog`)
- `src/components/property/detail/property-media-showcase.tsx` (PDP Gallery Privacy Gate -> `AuthDialog`)

## 1. Contextual Prompt Mapping (Serializable, Honest Copy)

| Trigger / Redirect Destination | Displayed Prompt Heading | Action / Non-Auto-Submit Guarantee |
| --- | --- | --- |
| `reason=session_expired` / `expired=1` | *Your session has expired* | Amber warning callout; preserves destination after sign-in |
| Wishlist / Save Property (`context="wishlist"`) | *Sign in to save this property* | Returns to page; does not fake saved state pre-login |
| Property Gallery / Enquiry (`/property/[slug]`) | *Continue to this property listing* / *Sign in to continue your property enquiry* | Returns directly to listing so user reviews and submits enquiry explicitly |
| Post Property (`/post-property`) | *Continue to Post Property* | Explicitly states *"Signing in does not publish or charge automatically."* |
| Broker Workspace (`/broker/*`, `/dashboard/broker`) | *Continue to Broker Workspace* | Directs Broker partners cleanly to their workspace |
| ₹25 Offer (`context="offer-25"`) | *Continue to the ₹25 Broker onboarding flow* | Explicitly states *"Signing in does not charge your account or auto-enroll you; you confirm all terms explicitly."* |
| Support Desk (`/dashboard/support`) | *Track your support tickets* | Returns user to their support thread list |
| Home Loans (`/home-loans*`) | *Continue to Home Loan Assistance* | Returns to loan application tracker |

## 2. Progressive-Enhancement `AuthDialog` Modal / Mobile Sheet

- Both Homepage `"Sign In to Save"` (`CuratedPropertiesExplorer`) and PDP `"Sign In to View Photos"` / `"Create Free Account"` (`PropertyMediaShowcase`) preserve standard `<Link href="/login?...">` semantics (supporting middle-click, new tab, SEO, and automated link assertions) while intercepting normal left-clicks to open the lazy-loaded **`AuthDialog`** (`next/dynamic`, `ssr: false` — saving `48–49 kB` on initial page load!).
- Inside `AuthDialog`, users can switch seamlessly between `Sign in` and `Create account` inline without leaving the property page, and dismiss via `Escape`, close `×`, or backdrop click.
- Evidence: `screenshots/interaction-states/auth-dialog-wishlist-desktop.png`, `screenshots/interaction-states/auth-dialog-pdp-desktop.png`, `screenshots/mobile/auth-sheet-mobile-390.png`.
