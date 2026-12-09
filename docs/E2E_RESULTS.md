# BhumiSetu — End-to-End (E2E) Execution Results

**Execution Date:** 2026-11-19  
**Target Environment:** Live production Next.js `15.5.29` server (`npm run start` at `http://localhost:3000`) connected to PostgreSQL 16 (`bhumisetu_dev`)  
**Runners Executed:**
1. Full Production HTTP, RBAC, CSRF, Load & Live PostgreSQL API E2E Suite (`production-verify-suite.mjs`)
2. Real Headless Chrome DevTools Protocol Browser E2E & Visual QA Suite (`chrome-e2e-visual-qa.mjs`)

---

## 1. Live Multi-Role Authentication Verification

| Role Account | Login API (`POST /api/auth/login`) | Session Cookie & Workspace Landing | Status |
|---|---|---|---|
| Super Admin (`admin@bhumisetu.in`) | `200 OK` | `/admin` + all 53 admin routes | **PASS** |
| Buyer (`buyer@bhumisetu.in`) | `200 OK` | `/dashboard/buyer` | **PASS** |
| Tenant (`tenant@bhumisetu.in`) | `200 OK` | `/dashboard/tenant` | **PASS** |
| Owner (`owner@bhumisetu.in`) | `200 OK` | `/dashboard/owner` | **PASS** |
| Broker (`broker@bhumisetu.in`) | `200 OK` | `/dashboard/broker` | **PASS** |
| Agency Agent (`agent@bhumisetu.in`) | `200 OK` | `/dashboard/agent` | **PASS** |
| Builder (`builder@bhumisetu.in`) | `200 OK` | `/dashboard/builder` | **PASS** |

---

## 2. Real Headless Chrome Interactive E2E Flows

| E2E Scenario | Measured Chrome Output | Status |
|---|---|---|
| **Property Contact Advertiser Modal + Escape Close** | `foundTrigger: true` (`"Contact Advertiser"`), `opened: true`, `closedAfterEsc: true` | **PASS** |
| **Buyer Login -> Notifications Center + Bell Popover + Escape Close + Enquiries** | `buyerLanding: "/dashboard/buyer"`, `brandBg: "rgb(36, 99, 235)"`, `overflowPx: 0`, `foundBell: true`, `dialogOpen: true`, `closedOnEsc: true`, Enquiries `h1Count: 1` | **PASS** |
| **Owner Login -> Overview + Post Property Wizard** | `ownerLanding: "/dashboard/owner"`, `ownerOverflow: 0`, `postOverflow: 0`, `h1Count: 1` | **PASS** |
| **Broker Login -> Brokerage Lead Pipeline & CRM** | `brokerLanding: "/dashboard/broker"`, `overflowPx: 0`, `h1Count: 1` | **PASS** |
| **Super Admin -> Overview, Media Library (`<AdminShell>`), CMS Studio, SEO Governance, Performance** | 5/5 screens rendered with `overflowPx: 0`, `brandBg: "rgb(36, 99, 235)"`, `cErr: 0`, `netErr: 0`; `/admin/media` 22/22 images loaded | **PASS** |
| **Mobile `375px` Admin Navigation Drawer Open & Vertical Scroll** | `mobileAdminOverflow: 0`, `foundBtn: true`, `dialogOpened: true`, `overflowY: "auto"`, `scrollHeight: 2151`, `clientHeight: 812`, `canScroll: true` | **PASS** |
| **30 Real Chrome Multi-Route Navigation Cycles** | `count: 30`, `p50Ms: 195`, `p95Ms: 267`, `maxMs: 285`, `consoleErrors: 0`, `pageExceptions: 0`, `failedRequests: 0` | **PASS** |

---

## 3. Live PostgreSQL API E2E Workflows (8/8 Passed)

| # | Workflow | Status |
|---|---|---|
| 1 | Buyer Favorite Save -> Verify Persisted -> Remove (`POST`/`GET`/`DELETE /api/properties/saved`) | **PASS** |
| 2 | Public Search Properties API (`/api/search/properties`) | **PASS** |
| 3 | Location Autocomplete API (`/api/locations/suggest`) | **PASS** |
| 4 | Owner Overview & Analytics APIs (`/api/owner/overview`, `/api/owner/analytics`) | **PASS** |
| 5 | Broker Overview, Leads & Agency APIs (`/api/broker/overview`, `/api/broker/leads`, `/api/broker/agency`) | **PASS** |
| 6 | User Notifications Bell & Preferences APIs (`/api/notifications`, `/api/notifications/unread-count`, `/api/notifications/preferences`) | **PASS** |
| 7 | Admin 8 Core Operational APIs (`users`, `properties`, `crm`, `media/overview`, `notifications/overview`, `settings/notifications`, `seo/overview`, `system/performance`) | **PASS** |
| 8 | CMS Pages Load & Revisions API (`/api/admin/cms/pages`) | **PASS** |

---

## 4. Security, Route Sweep & Load Summary

- **Route Coverage:** `146 / 146` targets HTTP `200 OK` with clean CSS chunks (`TTFB p50=10ms`, `p95=28ms`, `max=149ms`).
- **Security & Authorization Matrix:** `27 / 27` checks passed (unauth `401`/`307`, RBAC `403`, cross-origin CSRF `403`, cron secret `403`, prod `/dev-mail` `404`, SEO true HTTP `404`, security headers verified).
- **Controlled Concurrent Load Test (60 req, concurrency 10):** `0` errors (`0.0%`), `p50=110ms`, `p95=207ms`, `max=220ms`.
- **Hard Failures:** **`0`**.
