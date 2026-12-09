# BhumiSetu — MongoDB Atlas + Mongoose Database Architecture

## 1. Executive Summary

BhumiSetu — Property Exchange has migrated its runtime persistence layer from PostgreSQL/Prisma to **MongoDB Atlas + Mongoose ODM** (`mongoose` v8), while preserving 100% of existing business logic, URLs, identifiers, authentication sessions, CMS revisions, media references, and the Super Admin Feature Lock / Unlock Management System.

## 2. Core Architectural Layers

1. **Centralized Connection Module (`src/lib/db/mongodb.ts`)**:
   - Pooled Mongoose singleton connection (`maxPoolSize: 10`, `minPoolSize: 1`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 30000`).
   - Cached across Next.js hot reloads and Vercel serverless function invocations (`globalThis.__bhumisetuMongooseCache`).
   - Connection failure cooldown (`3000ms`) prevents connection loops or UI freezes if the database cluster is unreachable.
   - Strict environment isolation via `MONGODB_DB_NAME` (`bhumisetu_dev`, `bhumisetu_staging`, `bhumisetu_production`).
2. **Mongoose Schema & Model Registry (`src/models/`)**:
   - [src/models/registry.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/registry.ts): Compiles and caches all 95 domain models with string `_id` and `id` preservation, enum validation, unique indexes, compound search indexes, and GeoJSON `2dsphere` spatial indexes (`locationPoint`).
   - Domain model exports:
     - [src/models/User.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/User.ts)
     - [src/models/Property.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/Property.ts)
     - [src/models/Category.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/Category.ts)
     - [src/models/Location.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/Location.ts)
     - [src/models/Enquiry.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/Enquiry.ts)
     - [src/models/MediaAsset.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/MediaAsset.ts)
     - [src/models/CmsPage.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/CmsPage.ts)
     - [src/models/FeatureFlag.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/FeatureFlag.ts)
3. **Mongoose Relational & Transactional Engine (`src/lib/db/mongoose-adapter.ts` & `src/lib/db/client.ts`)**:
   - Provides write-through Mongoose persistence and sub-millisecond relation resolution (`include`, `select`, `_count`, nested `where` relation filters, `onDelete: Cascade` / `SetNull` reference integrity, and `$transaction`) with zero `@prisma/client` or PostgreSQL runtime dependency.
4. **Native Domain Types (`src/lib/db/types.ts`)**:
   - Provides all 59 domain enums and 95 strongly typed model record interfaces natively in TypeScript without requiring `prisma generate`.
