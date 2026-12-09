# Media Permission Matrix & Access Control

## 1. Role-Based Upload & Management Matrix

| Role | Upload Property Media | Upload CMS / Editorial / City / Category Media | Upload Website Brand / Favicon | Upload Agency Logo | Upload Private Verification Doc | View / Search Global Media Library (`/admin/media`) | Permanent Delete / Media Settings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | Yes (All) | Yes | Yes | Yes | Yes | Yes (Including Private Verification Docs) | Yes (`admin:manage_system_settings`) |
| `ADMIN` (CMS / Ops) | Yes | Yes (`admin:manage_cms_media`) | View Only (Requires `admin:manage_cms_settings`) | Yes | Reviewer-only read (`admin:review_business_verifications`) | Yes (Public & CMS assets; Private KYC hidden unless verification reviewer) | Archive Only (Permanent delete restricted to `SUPER_ADMIN`) |
| `OWNER` | Yes (Own listings) | No (`403`) | No (`403`) | No (`403`) | Yes (Own KYC/ownership docs) | Own assets only (`scopeMode=MY_ASSETS`) | No (`403`) |
| `BROKER` / `AGENCY_ADMIN` | Yes (Own & Agency listings) | No (`403`) | No (`403`) | Yes (Own Agency) | Yes (Own Agency RERA/KYC docs) | Own + Agency assets (`scopeMode=MY_ASSETS`) | No (`403`) |
| `AGENT` (Staff) | Assigned agency listings | No (`403`) | No (`403`) | No (`403`) | No (`403`) | Own uploads + assets on actively assigned properties | No (`403`) |
| `BUYER` / `TENANT` | No (`403`) | No (`403`) | No (`403`) | No (`403`) | No (`403`) | Own `USER_AVATAR` only | No (`403`) |
| `GUEST` (Unauthenticated) | No (`401`) | No (`401`) | No (`401`) | No (`401`) | No (`401`) | Public rendered pages only | No (`401`) |

## 2. Enforcement Points

- **Upload Initialization & Execution**: `assertCanUploadForPurpose` (`src/modules/media/access-policy.ts`) runs on `/api/media/upload-signature`, `/api/media/upload`, and `/api/media/finalize`.
- **Listing & Picker Queries**: `buildAuthorizedAssetWhere(actor, scopeMode)` scopes Prisma `WHERE` clauses at the database query layer so unauthorized assets are never returned in list responses.
- **Asset Mutation & Deletion**: `assertCanManageAsset(actor, asset, action)` verifies ownership (`ownerUserId === actor.userId`), agency membership (`actor.organizations`), or admin permission before allowing `UPDATE`, `ARCHIVE`, `REPLACE`, or `DELETE_PERMANENT`.
