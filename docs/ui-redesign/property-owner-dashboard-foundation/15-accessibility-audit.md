# 15 — Accessibility Audit (WCAG 2.2 AA)

Audited across `OwnerDashboardShell`, `OwnerOverviewView`, `OwnerPropertyCard`, `OwnerRecentEnquiriesCard`, `OwnerListingPlanBanner`, `OwnerAnalyticsChart`, and `OwnerRouteSkeleton`.

## 1. Key WCAG 2.2 AA Verification Checks

| Criterion | Status | Implementation Evidence |
| --- | :---: | --- |
| **Skip Navigation & Landmarks** | **PASS** | Skip link (`Skip to owner dashboard content` → `#owner-main-content`), semantic `<aside>`, `<header>`, `<nav aria-label="...">`, `<main>`, `<section aria-label="...">`, `<article>` |
| **Color Contrast (1.4.3 / 1.4.11)** | **PASS** | Deep Slate `#1E2936` on Ivory `#F8F4EA` (`> 13:1`), White on Burgundy Prime `#6B0F29` (`> 9.4:1`), Pass 2 upgraded photo overlay badges (`bg-surface/95`) ensuring crisp contrast over bright sky photography |
| **Use of Color (1.4.1)** | **PASS** | Every property status (`Published`, `Under Review`, `Changes Requested`, `Revision Pending`) and enquiry status uses explicit readable text labels alongside color |
| **Interactive Nesting & Keyboard (2.1.1)** | **PASS** | Zero `<button>` elements nested inside `<a>`/`<Link>`; `OwnerPropertyCard` links title separately from `Manage Listing`, `Edit`, and `More actions` Popover trigger |
| **Focus Management & Restoration (2.4.3 / 2.4.7)** | **PASS** | Global `:focus-visible` Burgundy outline (`2px solid`), mobile `Sheet` drawer restores focus cleanly to `mobileTriggerRef` on close |
| **Target Size (2.5.8)** | **PASS** | Mobile menu button `44×44px`, sidebar drawer rows `min-h-[44px]`, mobile primary `Post Property` CTA `48px` (`h-12`), card buttons `h-10` on mobile |
| **Chart & Non-Text Accessibility (1.1.1)** | **PASS** | `OwnerAnalyticsChart` exposes `role="img"`, descriptive `aria-label`, per-bar/node `<title>` tooltips, AND an equivalent numeric summary strip (`All-Time Views`, `30-Day Unique`, `Shortlisted`) |
| **Loading Announcements & Reduced Motion (2.3.3)** | **PASS** | `OwnerRouteSkeleton` uses `role="status"`, `aria-busy="true"`, `sr-only` text, and `motion-reduce:animate-none`; card image zoom uses `motion-reduce:transform-none` |
