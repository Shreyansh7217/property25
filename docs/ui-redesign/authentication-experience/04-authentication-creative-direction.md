# 04 — Authentication Creative Direction

## 1. Concept Selection

Evaluated three directions against Property25's locked brand design system (Prompts 01–04):
- **Concept A (Split-Screen Architectural):** Best for full-page `/login`, `/register`, and `/broker/login` on desktop (`>= 1024px`) — establishes immediate real estate credibility with twilight architectural photography while keeping the right form column strictly focused (`440px`).
- **Concept B (Minimal Centered Surface):** Best for transactional status & verification workflows (`/complete-profile`, `/broker/onboarding`, `/broker/status`, `/account/access-review`, `/account/restricted`) and all mobile viewports (`< 1024px`) where decorative imagery wastes critical viewport space.
- **Concept C (Signature Property25 Hybrid — SELECTED):** Combines **Concept A** on desktop entry pages (`AuthPageLayout variant="split"`), **Concept B** on mobile and status/OTP screens (`AuthPageLayout variant="centered"`), and a crisp **464px focused modal / mobile sheet (`AuthDialog`)** for contextual in-place triggers (Homepage Wishlist & PDP Gallery Gate).

## 2. Locked Palette Governance

- **White (`#FFFFFF`)** authentication form canvas inside **Ivory Creme (`#F8F4EA`)** page backdrop.
- **Burgundy Prime (`#6B0F29`)** reserved strictly for primary CTAs (`Sign in securely`, `Create account`, `Verify & continue`), selected role borders/icon boxes/checkmarks, eyebrow pills, and focus rings.
- **Deep Slate (`#1E2936`)** for all H1/H2 headings, labels, input values, and the left architectural scrim (`linear-gradient` Deep Slate -> subtle Burgundy base ensuring `>12:1` contrast on every white text node).
- **Slate Blue (`#2F4A64`)** for secondary links, phone normalization hints, and OTP resend timer readouts.
- **Soft Gray (`#D5D9DD`)** for `1px` input, card, and divider boundaries.
