# 15 — Save, Draft & Unsaved Changes Management

- **Manual Save & Draft Persistence:** `PropertyPostingWizard` supports explicit `Save Draft` and `Submit for Approval` against `POST /api/account/properties`, displaying confirmed server version numbers (`v2`) only after HTTP 201/200 confirmation.
- **Honest Non-Autosave Disclosure:** Because backend server autosave is not enabled, no fake "Auto-saved" indicator is displayed.
- **Unsaved Changes Protection:** `isDirty` tracks meaningful form mutations and attaches a native `beforeunload` warning while `isDirty && !submittedComplete`, preventing accidental tab close without blocking clean visits or preview dialogs.
- **Optimistic Concurrency (`expectedVersion`):** Both editor saves and lifecycle status mutations (`OwnerPropertiesWorkspace`, `OwnerPropertyCockpit`) pass `expectedVersion`; HTTP `409` conflicts show a clear warning and `Refresh Latest Version` recovery button rather than silently overwriting newer changes.
