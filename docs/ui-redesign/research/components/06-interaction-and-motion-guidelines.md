# Property25 — Interaction & Motion Design Guidelines (Phase 02)

> **Runtime Standard:** Use Property25's already-installed **`motion@12.4.7`** (`import { ... } from "motion/react"`) combined with CSS transitions for simple hover/focus states.  
> **Zero Competing Animation Runtimes:** Do **not** install `gsap`, `@gsap/react`, `react-spring`, `lottie`, or `cobe`.  
> **Guiding Principle:** Motion in a high-trust commercial real estate marketplace exists solely to confirm user action, clarify spatial hierarchy, and preserve orientation — never to decorate, delay, or distract from scanning prices, carpet areas, and locations.

---

## 1. Approved Timing & Easing Tokens

Validated in the Component Lab (`docs/ui-redesign/research/component-lab/lab.css` & `#lab-motion-type`):

| Token | Value | Use Cases |
|---|---|---|
| `--motion-fast` | `150ms` | Button hover/active feedback, wishlist heart toggle confirmation, checkbox/chip selection, focus rings, map pin highlight |
| `--motion-base` | `220ms` | Segmented intent tab indicator glide (`AnimatedBackground`), popover open/close, accordion/FAQ disclosure, Enquiry ↔ Schedule Visit `TransitionPanel` |
| `--motion-drawer` | `260ms` | Mobile navigation `Sheet`, mobile filter `Sheet`, gallery fullscreen `Dialog` lightbox fade/scale |
| `--motion-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | Crisp commercial deceleration curve (confident settle with **zero** bouncy spring overshoot) |
| `--motion-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Fast, decisive dismissal (`140–180ms`) for dialogs, popovers, and banners |

---

## 2. Three-Tier Motion Classification

### Tier 1 — Approved Functional Motion (Use Across Core Marketplace Workflows)

| Pattern | Source Primitive | Behavior Specification | Reduced-Motion Fallback |
|---|---|---|---|
| **Intent & View-Mode Tab Indicator Glide** | `Motion Primitives` `animated-background` (`layoutId`) | Smooth `200ms` horizontal pill slide between `Buy / Rent / New Projects / Commercial / PG / Plots` or `Grid / Split Map` | Instant background swap (`duration: 0`) |
| **Mega Menu & Filter Popover Transitions** | Radix `NavigationMenu` / `Popover` + CSS opacity/translateY (`4px`) | `160ms` fade + `4px` rise on open; instant or `120ms` fade on Escape/outside click | Opacity-only instant toggle (`translateY: 0`) |
| **Mobile Navigation & Filter Sheets** | Radix `Sheet` (`@radix-ui/react-dialog`) | `240ms` slide-in from right/bottom with `rgba(30, 41, 54, 0.45)` backdrop fade | Instant open/close without slide translation |
| **Accordion & Progressive Spec Disclosures** | `Motion Primitives` `accordion` / `disclosure` on Radix | `200ms` smooth height reveal + `180deg` chevron rotation | Instant expand/collapse |
| **Enquiry ↔ Schedule Visit Panel Swap** | `Motion Primitives` `transition-panel` (`49L`) | `180ms` subtle opacity + `6px` vertical swap when switching contact modes | Instant panel swap |
| **Wishlist Heart & Compare Toggle Confirmation** | CSS `transform: scale(1.08)` (`150ms`) | Immediate tactile confirmation synced with header Saved counter badge | Color/fill swap only (no scale bounce) |
| **Calculator Output Updates** | `Motion Primitives` `animated-number` (`36L`) | Subtle `tabular-nums` interpolation when dragging EMI/Stamp Duty calculator sliders | Immediate text update |
| **Skeleton Loading Shimmer** | CSS `p25Shimmer` (`1.6s linear`) on dimension-matched boxes | Communicates active fetch without layout shift | Static soft-gray surface (`#ECEFF2`), zero shimmer |

### Tier 2 — Approved Supporting Visual Motion (Restricted Surfaces Only)

| Pattern | Allowed Surfaces | Strict Constraints |
|---|---|---|
| **Subtle Property Photo Hover Zoom (`scale(1.03)`)** | Standard discovery cards, category photo tiles, metro city tiles | Apply ONLY inside `@media (hover: hover) and (pointer: fine)` with `overflow: hidden` and `280ms` ease-out. Disabled under reduced motion. |
| **Below-Fold Editorial Section Reveal** | `Motion Primitives` `in-view` (`59L`) or `Magic UI` `blur-fade` (opacity + `8px` rise only; **no blur**) | **NEVER** apply to Above-the-Fold Hero, Navigation, Primary Search, or First-Viewport Property Cards (protects LCP & scan speed). Trigger `once: true`. |
| **Verified Live Statistic Ticker** | `Magic UI` `number-ticker` (`75L`) | Permitted **ONLY** on verified live database statistics (never placeholder or unverified marketing numbers). Snap immediately under reduced motion. |

### Tier 3 — Explicitly Rejected Motion Patterns (Do Not Implement)

| Rejected Pattern | Upstream Source(s) Inspected | Reason for Rejection |
|---|---|---|
| **Continuous Glowing Border Loops** | `Magic UI` `border-beam`, `21st.dev` `Border Beam Search` | AI-SaaS visual cliché; drains battery/GPU and undermines real estate trust; breaks TW `3.4.17` (`bg-linear-to-*`). |
| **3D Perspective Card Tilt / Mouse Spotlight** | `React Bits` `tilted-card` (694L), `spotlight-card` (341L) | Causes motion fatigue across multi-card SRP grids; inconsistent on mobile touch screens. |
| **Animated Headlines / Scrambled Text / Vanishing Inputs** | `React Bits` `blur-text`, `split-text`, `decrypted-text`; `Magic UI` `text-animate`; `Aceternity` `placeholders-and-vanish-input` | Delays LCP, obscures property prices/headings, breaks screen-reader clarity, or pulls `gsap@^3.13.0`. |
| **Hover-Blurring Sibling Cards** | `Aceternity` `focus-cards`, `direction-aware-hover` | Blurring neighboring listings prevents buyers from comparing asking prices side by side. |
| **WebGL / 3D Circular Galleries & Globes** | `React Bits` `circular-gallery` (1,244L), `Magic UI` `globe` (`cobe`) | Massive JS/GPU cost; makes inspecting apartment photography and floor plans worse than standard carousels. |
| **Scroll-Hijacking Card Stacks & Auto-Sliding Heroes** | `React Bits` `scroll-stack`, `Aceternity` `sticky-scroll-reveal`, `images-slider` | Fights native scrolling, degrades mobile usability, and violates WCAG 2.2.2 Pause/Stop/Hide. |
| **Continuous Marquee Strips & Shiny Shimmer Text** | `Magic UI` `marquee`, `animated-shiny-text` | Visual clutter associated with low-credibility promotional templates. |

---

## 3. Mandatory `prefers-reduced-motion` Enforcement Contract

Every motion-enabled component imported from `Motion Primitives` (0/10 upstream components included `useReducedMotion`!) or custom-authored **must** pass two mandatory gates:

1. **Global CSS Safety Net (`src/app/globals.css`):**
   ```css
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after {
       animation-duration: 0.01ms !important;
       animation-iteration-count: 1 !important;
       transition-duration: 0.01ms !important;
       scroll-behavior: auto !important;
     }
   }
   ```
2. **React Runtime Motion Config (`MotionConfig reducedMotion="user"`):**
   Wrap the public app shell in `<MotionConfig reducedMotion="user">` from `motion/react`, AND check `const prefersReduced = useReducedMotion()` inside custom `InView`, `AnimatedBackground`, and `AnimatedNumber` wrappers so transitions resolve synchronously with `duration: 0`.

---

## 4. Core Keyboard & Interaction Standards

Verified across all 18 automated Playwright assertions in the Component Lab:

- **Escape Dismissal + Focus Restoration:** Every mega menu, filter popover, autocomplete listbox, mobile drawer `Sheet`, gallery lightbox `Dialog`, and ₹25 offer `Dialog` closes cleanly on `Escape` and restores focus to the invoking trigger button.
- **Autocomplete Combobox Keyboard Loop:** `ArrowDown` / `ArrowUp` traverse grouped results (`Cities`, `Localities`, `Projects`), `Enter` adds a removable location chip (max 3), `Backspace` on empty input removes the last chip, `Escape` closes the dropdown without clearing typed text.
- **Gallery Lightbox Keyboard Loop:** `ArrowRight` / `ArrowLeft` advance/rewind photos with live `N / Total` caption announcements; `Tab` remains trapped inside the modal via Radix `Dialog`.
- **Zero-Surprise State Transitions:** Changing a filter immediately updates active filter chips, results count (`aria-live="polite"`), and synchronized map markers without unexpected page jumps.
