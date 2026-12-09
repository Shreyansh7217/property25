# BhumiSetu — MongoDB Atlas + Mongoose Test Results (`MONGODB_TEST_RESULTS.md`)

## 1. Automated Verification Summary

| Verification Gate | Command | Result |
|---|---|---|
| **Environment Pre-Flight Validator** | `npm run env:validate -- --target=local` | **PASS — 9 passed, 0 errors** (`MONGODB_URI` & `MONGODB_DB_NAME` verified) |
| **TypeScript Typecheck** | `npm run typecheck` (`tsc --noEmit`) | **PASS — 0 errors** |
| **ESLint Check** | `npm run lint` (`eslint src tests --max-warnings=0`) | **PASS — 0 errors, 0 warnings** |
| **Vitest Unit & Integration Suite** | `npm test` (`vitest run`) | **PASS — 40/40 test files, 211/211 tests passed** (including [tests/mongodb-migration.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/mongodb-migration.test.ts) and [tests/feature-lock-management.test.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/feature-lock-management.test.tsx)) |
| **Next.js Production Build (Zero Prisma / PostgreSQL Stopped)** | `npm run build` (`next build`) | **PASS — Exit code 0** (`32/32` static pages + all dynamic routes compiled; First Load JS shared: `102 kB`) |
| **Phase 20 Full MongoDB E2E Suite (with PostgreSQL Stopped)** | `node scratch/verify-mongodb-full-e2e.mjs` | **PASS — 35/35 E2E checks passed** |
| **Section 13 Feature Lock & Headless Chrome Visual Suite** | `node scratch/verify-feature-locks-e2e.mjs` | **PASS — 33/33 checks passed, 0 JS errors, 0px horizontal overflow on desktop & mobile** |

## 2. Live Response Latency Measurements on MongoDB + Mongoose (Phase 15 & Phase 20 Test 8)

All measurements recorded against the production build (`npm run start`) with `bhumisetu-postgres` stopped:

| Route / Operation | HTTP Status | Measured Response Time |
|---|---|---|
| `GET /api/health` (MongoDB `db.admin().ping()`) | `200 OK` | `4ms–6ms` ping (`54ms` total) |
| `GET /` (Public Homepage + MongoDB CMS Showcases) | `200 OK` | `85ms–96ms` |
| `GET /properties` (Public Property Results) | `200 OK` | `16ms–18ms` |
| `GET /properties?city=Bengaluru&minPrice=5000000` (Filtered Search) | `200 OK` | `17ms–18ms` |
| `GET /search` (Advanced Search Workspace) | `200 OK` | `15ms–17ms` |
| `GET /search?intent=projects` (Projects Intent Search — Phase 9 Retest) | `200 OK` | `11ms–13ms` |
| `GET /property/4-bhk-contemporary-garden-villa-whitefield-bengaluru` | `200 OK` | `46ms–65ms` |
| `GET /admin` (Super Admin Dashboard Metrics & Recent Audit Logs) | `200 OK` | `27ms` |
| `GET /admin/properties` (Super Admin Property Inventory) | `200 OK` | `12ms` |
| `GET /admin/enquiries` (Super Admin Enquiries & Listing Requests) | `200 OK` | `10ms` |
| `GET /admin/cms` (Super Admin CMS Studio) | `200 OK` | `21ms` |
| `GET /admin/media` (Super Admin Media Library) | `200 OK` | `14ms` |
| `GET /admin/settings/features` (Super Admin Feature Management) | `200 OK` | `20ms` |
| `GET /admin/audit-logs` (Super Admin Audit Logs) | `200 OK` | `11ms` |
