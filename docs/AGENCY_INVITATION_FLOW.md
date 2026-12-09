# Agency Invitation & Token Lifecycle

## Cryptographic Security Design

1. **Invitation Generation (`POST /api/broker/agency/invitations`)**:
   - Generates a random 24-byte URL-safe token (`randomBytes(24).toString("base64url")`) and stores ONLY its server-peppered HMAC-SHA-256 digest (`hashOpaqueToken(rawToken)`) inside `OrganizationInvitation.tokenHash`.
   - Plaintext tokens are never persisted in PostgreSQL (`bhumisetu_dev`) or returned in admin/listing endpoints.
   - Expiration is computed from `PropertyPostingSettings.agencyInvitationExpiryDays`.
   - Prevents duplicate invitations for existing active agency members or un-expired pending invites (`409 Conflict`).

2. **Honest Email Delivery Reporting (`deliverAgencyInvitationEmail`)**:
   - Uses BhumiSetu's Resend / dev-capture transport helper (`src/modules/auth/email.ts`).
   - Records real `OrganizationInvitationDeliveryStatus` on each row: `SENT`, `DEV_CAPTURED`, `NOT_CONFIGURED`, or `FAILED`.
   - When the email provider is unconfigured (`NOT_CONFIGURED`), no fake "email delivered" message is shown; existing registered users still receive an in-app `Notification` linking to `/dashboard/broker/agency/invitations?token=...`.

3. **Email-Verified Claim & Replay Defense (`POST /api/broker/agency/invitations/accept`)**:
   - Requires an authenticated user (`userId` present, `status === "ACTIVE"`, `emailVerifiedAt !== null`).
   - Compares `inv.inviteeEmail.toLowerCase() === user.email.toLowerCase()` (`403` on mismatch).
   - Rejects revoked (`revokedAt`), already-accepted (`acceptedAt`), expired (`expiresAt <= now`), or `SUSPENDED` agency invitations.
   - Uses atomic `updateMany` inside a Serializable transaction checking `{ acceptedAt: null, revokedAt: null, expiresAt: { gt: now } }` to block race-condition replay attacks (`409` on concurrent claim), then upserts `OrganizationMembership`, logs `AuditLog` (`agency.invitation.accept`), and notifies the inviting manager.
