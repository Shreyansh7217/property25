# 08 — Upcoming Features Directory Specification

Implemented at `/dashboard/broker/upcoming-features` ([`page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/upcoming-features/page.tsx), [`loading.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/upcoming-features/loading.tsx), and [`broker-upcoming-features-directory.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-upcoming-features-directory.tsx)).

## 1. Access & Security
- Reuses existing broker authentication (`getCurrentActor()` → `307` redirect to `/login`) and broker authorization (`requireVerifiedBrokerOrOnboardingUser(actor)`).
- Informational frontend-only page — introduces zero database tables, zero API endpoints, and zero subscription triggers.

## 2. Layout & Discovery Features
- **Header (`DashboardPageHeader`):** Eyebrow (`Property25 Broker Operating System · Product Preview`), Title (`What's coming to Property25`), count badge (`18 Coming Soon · 6 Expanding Soon`), and `Back to Overview ↗` action.
- **Filter Controls:**
  - Instant client keyword search across titles, descriptions, capabilities, and keywords.
  - Availability scope toggle: `All (24)` | `Coming Soon (18)` | `Live + Enhancements (6)`.
  - Horizontal category pills: `All Categories`, `Buyer Intelligence`, `Lead Quality`, `Communication`, `AI & Automation`, `Property Marketing`, `Team & Network`.
- **Responsive Card Grid:** `grid-cols-1` (mobile) → `md:grid-cols-2` (tablet / compact desktop) → `xl:grid-cols-3` (desktop).
- **Card Anatomy:** `44 × 44px` brand icon container, clear status badge (`Coming Soon` lock badge OR `Live + Planned` emerald badge), title, short description, `"Learn more ↗"` button opening the shared `BrokerComingSoonDialog` (`hideExploreDirectoryLink={true}`), plus `"Open live tool"` link on partially implemented cards.
- **Sidebar Entry:** Single restrained `Upcoming Features` item (`Sparkles` icon) at the bottom of `Account` — zero fake unread count and zero promotional clutter.
