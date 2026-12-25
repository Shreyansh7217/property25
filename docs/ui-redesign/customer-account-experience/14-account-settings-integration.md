# 14 — Account Settings Integration (Phase 28)

## Seamless Phase 6 Unification (Prompts 26 + 27 + 28)

Every customer-facing workspace connects directly into the Prompt 27 Account Settings suite without duplicating any settings forms or conflicting state:

- **`CustomerAccountLayout` Navigation:** Includes a persistent `Account Settings` destination (`/dashboard/profile`) across desktop and mobile customer pages.
- **`CustomerAccountOverview` Integration:**
  - Directly reuses Prompt 27's `AccountProfileSummary` component (Radix `Avatar` initials, role/status badges, real Email & Mobile verification status badges, masked mobile, membership & last sign-in metadata).
  - Includes a clean bottom settings bar linking straight to:
    - Personal Profile (`/dashboard/profile`)
    - Security & Privacy (`/dashboard/settings`)
    - Notification Settings (`/dashboard/settings/notifications`)
- **Notification Center ↔ Notification Preferences Bridge:**
  - `NotificationCenterWorkspace` header exposes `Notification Preferences` → `/dashboard/settings/notifications`, and `NotificationPreferencesConsole` links back to `Notification inbox` → `/dashboard/notifications`.
  - `GlobalNotificationBell` dropdown footer links directly to both `View All Notifications` (`/dashboard/notifications`) and `Preferences` (`/dashboard/settings/notifications`).
- **Zero Duplicate Forms & Preserved Consent Boundaries:** No profile editing, password change, or marketing consent controls were duplicated outside `/dashboard/profile` and `/dashboard/settings*`.
