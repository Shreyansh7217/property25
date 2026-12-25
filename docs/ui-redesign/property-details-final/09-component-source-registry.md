# 09 — Component Source Registry & Architectural Reuse (Prompt 19)

## Newly Created Production Modules
| File | Responsibility | Design System & Primitives Used |
|---|---|---|
| `src/components/property/detail/property-contact-identity.tsx` | Role-specific CTA label resolver (`resolveRoleContactCopy`), advertiser identity card (`PropertyContactIdentity` — full & compact variants), and inactive/Sold banner (`PropertyAvailabilityState`). | Approved Property25 palette tokens, `lucide-react` icons, WCAG 2.5.3 `.sr-only` compatibility suffix, Next.js `Link` for `/developers/[slug]`. |
| `tests/phase19-conversion-experience.test.tsx` | End-to-end component & interaction verification suite (4 test cases covering role CTAs, inline validation, IST quick visit chips, consent-gated phone reveal with `tel:`/`wa.me`, idempotency/retry error recovery, and Sold/inactive transition handling). | Vitest + `@testing-library/react` + `@testing-library/user-event`. |

## Upgraded Production Modules
| File | Phase 19 Enhancements | Preserved Contracts |
|---|---|---|
| `src/components/property/detail/property-contact-modal.tsx` | Migrated to `@radix-ui/react-dialog` (`z-[var(--z-lightbox,60)]`); desktop `max-w-[500px]` dialog + mobile `92dvh` bottom sheet; unified `<form>` wrapping scrollable body + sticky safe-area footer; 8-state submission machine; `submitLockRef` + `activePropertyIdRef` + stable `idempotencyKey`; IST quick date chips; unclipped `sm:grid-cols-[165px_minmax(0,1fr)]` time-window selector; consent-gated `tel:` & safe `wa.me` links; sticky footer error banner; focused `Done` confirmation button (`doneButtonRef`). | Exact `POST /api/enquiries` and `POST /api/properties/[slug]/contact-reveal` payloads, consent fields, and `trackAccountInterest()` non-blocking telemetry. |
| `src/components/property/detail/property-advertiser-sidebar.tsx` | Integrated `PropertyContactIdentity` and `PropertyAvailabilityState`; upgraded desktop primary CTA (`h-12` Burgundy Prime) and compact secondary buttons (`Request Callback`, `Schedule Site Visit`); auto-close modal guard when listing becomes Sold/inactive; upgraded `MobilePropertyContactBar` (`data-testid="mobile-sticky-contact-bar"`) with price + role caption, Callback & Site Visit icon triggers, Burgundy primary CTA, and automatic hide when mobile sheet opens. | Existing prop signature, shortlist/compare/share actions, and mobile bottom spacing clearance. |

## Third-Party Primitives Reused (Zero New Packages Installed)
- `@radix-ui/react-dialog`: Accessible dialog semantics, focus trap, Escape handling, and trigger focus restoration (already installed in `package.json`).
- `lucide-react`: Crisp 1.75px stroke iconography.
- Zero external CSS frameworks, zero duplicate modal libraries, zero new runtime bundle dependencies (`103 kB` shared First Load JS unchanged).
