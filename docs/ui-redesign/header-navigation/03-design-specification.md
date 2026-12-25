# Property25 — Phase 06 Header Visual & Interaction Design Specification

## 1. Approved Brand Palette Application

All header surfaces, controls, borders, and states consume centralized Phase 04 semantic tokens with zero arbitrary decorative colors:

| Approved Token | Exact Hex | Production Role in Header & Navigation |
|---|---|---|
| **Burgundy Prime** | `#6B0F29` | `Post Property` CTA fill, active section bottom indicator bar (`2.5px`), active category/drawer left accent, `property25` `"25"` wordmark accent, location pin icon, selected city/account states, keyboard focus ring (`12.17:1` contrast on white). |
| **Slate Blue** | `#2F4A64` | Mega-menu uppercase column eyebrows (`text-slate-blue-700`), navigation link icons, chevrons, secondary utility icons (`Search`, `Heart`, `Account`), support links (`9.19:1` contrast on white). |
| **Soft Gray** | `#D5D9DD` | Header hairline bottom border, vertical brand-to-location divider, button/panel borders, accordion/menu dividers (never used for readable body text). |
| **Ivory Creme** | `#F8F4EA` | City Selector trigger (`bg-warm/75`), mega-menu feature cards (`bg-warm`), hover highlight for menu links, modal/popover/drawer header bands (`bg-warm/60–75`), mobile account card. |
| **Deep Slate** | `#1E2936` | Primary navigation typography, modal titles, wordmark `"property"` ink, link labels (`14.73:1` contrast on white). |

---

## 2. Responsive Layout Geometry & Breakpoint Behavior

| Viewport Band | Header Height (`--public-header-height`) | Visible Controls | Alignment & Optical Rhythm |
|---|---|---|---|
| **320px–339px** (Compact Mobile) | `64px` (`65px` incl. `1px` border) | Drawer toggle (`40×40`), Brand symbol mark (wordmark hidden only `<340px` to prevent clipping), City pin (`40×40`), Burgundy `Post` CTA (`40px`) | `10px` radius across all controls; zero overflow. |
| **340px–419px** (Standard Mobile — 360, 390px) | `64px` | Drawer toggle, Full `property25` mark + wordmark, Compact City pin button (`40×40`), Burgundy `+ Post` CTA (`40px`) | Unclipped logo (`103–117px`), generous middle clearance. |
| **420px–639px** (Large Mobile — 430px) | `64px` | Drawer toggle, Full `property25` lockup, Expanded Ivory City Selector (`All India ▾`, `max-w-[9rem]`, zero truncation), `+ Post` CTA | Clean spacing; mobile Search stays inside hero & drawer to prevent header crowding. |
| **640px–1023px** (Tablet — 768px) | `72px` (`73px` incl. border) | Drawer toggle, `property25`, vertical divider, City Selector, Search icon, Account dropdown (`md:`), `Post Property` CTA | Smooth transition; full `Post Property` copy restored. |
| **1024px–1279px** (Landscape Tablet / Small Laptop) | `72px` | Drawer toggle, `property25`, divider, City Selector, Search icon, Saved Properties (`lg:`), Account dropdown, `Post Property` CTA | Prevents horizontal wrapping of 5 mega-menu triggers until `1280px`. |
| **1280px–1920px+** (Desktop) | `76px` (`77px` incl. border) | `property25`, divider, City Selector, Centered Primary Nav (`Buy`, `Rent`, `Commercial`, `New Projects`, `Explore`), Saved Properties, Notifications (auth), Labeled `Account ▾` / User Name, `Post Property` CTA | Max container `wide`; `40px` uniform height & `10px` corner radius on all pill/button controls; zero link wrapping. |

---

## 3. Interaction & Motion Rules
- **Hover + Click Mega Menus:** Mouse pointer hover opens after `130ms` (switching between open sibling categories takes `40ms`; closing after pointer leave waits `180ms`), while click pins the menu in `"click"` mode until outside pointer-down, `Escape`, route navigation, or trigger re-click.
- **Keyboard Accessibility:** All nav links and disclosure triggers expose clear `focus-visible` Burgundy rings (`outline` / `ring-2`), `aria-expanded`, `aria-controls`, `aria-current="page"`, and deterministic `Escape` focus restoration back to the exact trigger button (`Buy menu`, `Open main navigation menu`, etc.).
- **Reduced Motion:** Mega-menu entrance animation (`animate-in fade-in-0 slide-in-from-top-1 duration-fast`) includes `motion-reduce:animate-none`.
- **Sticky Behavior:** `sticky top-0 z-[var(--z-header)]` on an opaque white `bg-surface` bar; scrolls beyond `8px` transition `border-border` -> `border-border-strong/70` and `shadow-subtle` -> `shadow-card` with zero layout shift.
