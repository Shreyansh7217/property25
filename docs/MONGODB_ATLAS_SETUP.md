# Land Space Finder — MongoDB Atlas Setup & Operations

## 1. Active Database Target

- **Primary Database Engine**: MongoDB Atlas (Replica Set with TLS/SSL)
- **Database Name**: `landspacefinder`
- **ODM / Driver**: `mongoose` (cached singleton pool in `src/lib/db/mongodb.ts`)

## 2. Database User & Least-Privilege Security

1. In MongoDB Atlas -> **Database Access**, grant the application database user `readWrite` on `landspacefinder` only (avoid cluster-wide `atlasAdmin` for runtime).
2. Rotate the database password after initial integration and update `MONGODB_URI` in `.env` and your hosting provider (Vercel / Railway / EC2).
3. Restrict **Network Access** to your server/egress IPs before public launch.
4. Keep `MONGODB_URI` strictly server-side; never expose it via `NEXT_PUBLIC_*` variables.

## 3. Environment Variables

```env
MONGODB_URI="mongodb+srv://<db_username>:<db_password>@<cluster-host>/landspacefinder?retryWrites=true&w=majority"
MONGODB_DB_NAME="landspacefinder"
```

## 4. Migration, Branding Sync & Verification Commands

- **Import all collections idempotently & sync indexes**:
  ```bash
  npm run db:migrate:mongo
  ```
- **Apply Land Space Finder branding migration**:
  ```bash
  npm run db:migrate:brand
  ```
- **Validate document parity and foreign-key integrity**:
  ```bash
  npm run db:validate:mongo
  npm run db:reconcile:mongo
  ```
- **Run full one-shot setup & validation**:
  ```bash
  npm run db:setup
  ```
