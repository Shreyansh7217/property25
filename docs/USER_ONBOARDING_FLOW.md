# User Onboarding Flow

## Individual accounts

1. Choose Buyer, Tenant, Owner, Broker, or Builder at `/register`.
2. Submit contact details and a 12+ character password. The server normalizes email/phone values, validates the account-specific fields, and records terms acceptance.
3. Confirm the email using the one-time link. Until confirmation, login is denied.
4. Sign in at `/login`. The session is stored server-side and the role dashboard is selected from current database assignments.
5. Update account profile, notification preferences, email/password, and sessions from `/dashboard/profile`, `/dashboard/settings`, and `/dashboard/sessions`.

Owners receive OWNER access after email verification. Tenants receive both BUYER and TENANT. Broker and Builder users receive basic BUYER access while their separate professional role is pending review.

## Broker and builder review

Complete the broker agency/work-city/contact details or builder company/representative/contact/operating-city details under `/dashboard/profile`. Submit the profile to the review queue. An administrator reviews the submitted snapshot in `/admin/verifications` and records an approval, rejection, or suspension with a reason for negative decisions. Approval creates the professional role assignment in the same transaction as the verification decision. Changes to a previously verified business profile remove the professional assignment and require another review.

## Account recovery

Use `/forgot-password` to request a generic recovery response. The link expires after one hour and is single-use. On completion all existing sessions are revoked. Account email changes require confirmation at the new address and revoke all sessions when the change is committed.

## Administrative onboarding

The first administrator is provisioned explicitly with `ALLOW_SUPER_ADMIN_BOOTSTRAP=true npm run auth:bootstrap-admin`. The command requires an interactive terminal, prompts for a password without echoing it, creates a verified account, and refuses to create another active SUPER_ADMIN. No default credentials are shipped.

