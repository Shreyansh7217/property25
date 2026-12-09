# Land Space Finder — MongoDB Atlas + Cloudinary Integration Guide

This application is connected directly to **MongoDB Atlas** (database: `landspacefinder`) via **Mongoose** and uses **Cloudinary** for cloud media delivery.

---

## Architecture Summary

| Component | Production Stack |
| :--- | :--- |
| **Application** | Next.js 15 (App Router, API Routes, Server Components) |
| **Primary Database** | **MongoDB Atlas** (`landspacefinder`) via pooled Mongoose singleton ([mongodb.ts](./src/lib/db/mongodb.ts)) |
| **Media Storage & CDN** | **Cloudinary** (`MEDIA_PROVIDER="CLOUDINARY"`) with signed uploads & `f_auto,q_auto` CDN transforms |
| **Launch Scope** | Two-Surface Public Launch Mode (`PUBLIC_LAUNCH_MODE="true"`): Public Website + Super Admin Console (`/admin`) |

---

## Super Admin Access

- **Login URL**: `http://localhost:3000/login?next=/admin` (or your production domain `/login?next=/admin`)
- **Super Admin Email**: `admin@bhumisetu.in`
- **Super Admin Password**: `BhumiSetu@2026`

> [!IMPORTANT]
> Only Admin Console roles (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `SUPPORT_STAFF`) can sign in while `PUBLIC_LAUNCH_MODE="true"`. Before public launch, rotate the MongoDB Atlas database user password, set a unique 32+ byte `AUTH_SECRET`, and update the Super Admin password.

---

## Required Environment Variables

```env
# Application & Public Launch Scope
NODE_ENV="production"
APP_ENV="production"
NEXT_PUBLIC_APP_ENV="production"
NEXT_PUBLIC_APP_NAME="Land Space Finder"
NEXT_PUBLIC_APP_URL="https://your-domain.com"
PUBLIC_LAUNCH_MODE="true"
NEXT_PUBLIC_PUBLIC_LAUNCH_MODE="true"

# MongoDB Atlas (Server-Side Only — NEVER prefix with NEXT_PUBLIC_)
MONGODB_URI="mongodb+srv://<db_username>:<db_password>@cluster0.jq10u4t.mongodb.net/landspacefinder?retryWrites=true&w=majority&appName=LandSpaceFinder"
MONGODB_DB_NAME="landspacefinder"

# Cloudinary Media Storage (Server-Side Secrets)
MEDIA_PROVIDER="CLOUDINARY"
MEDIA_ENVIRONMENT="production"
ALLOW_LOCAL_MEDIA_STORAGE="false"
CLOUDINARY_CLOUD_NAME="<your-cloud-name>"
CLOUDINARY_API_KEY="<your-api-key>"
CLOUDINARY_API_SECRET="<your-api-secret>"

# Authentication & Security (Server-Side Only)
AUTH_SECRET="<openssl rand -base64 48>"
SESSION_COOKIE_NAME="bhumisetu_session"
AUTH_TRUST_PROXY_HEADERS="true"
AUTH_DEV_MAIL_CAPTURE="false"
ALLOW_DEV_SEED="false"
```

---

## Operations & Verification Commands

```bash
# 1. Import records, apply Land Space Finder branding, and validate counts on MongoDB Atlas
npm run db:setup

# 2. Verify zero broken foreign references across all 95 collections
npm run db:reconcile:mongo

# 3. Validate deployment environment variables
npm run env:validate

# 4. Full verification gate (env, TypeScript, ESLint, Vitest)
npm run deploy:check
```
