# 10 — RERA Transparency & Construction Timeline Standards

## RERA Regulatory Disclosure (`ProjectReraSection`)
- **Explicit Source Attribution:** Always labels recorded numbers as `"Project RERA Registration Number (Provided by Developer)"` and badge `"RERA Registration Recorded"` — NEVER claims `"RERA Verified"` without real government API verification.
- **One-Click Copy:** Includes accessible `Copy RERA ID` action with confirmation state.
- **Expanded State RERA Portal Directory (13 Major States):** Links directly (`rel="noopener noreferrer"`) to official State RERA portals for Karnataka, Maharashtra, Telangana, Tamil Nadu, Haryana, Uttar Pradesh, Delhi, Gujarat, Rajasthan, West Bengal, Kerala, Punjab, and Madhya Pradesh so buyers can independently confirm project validity, sanctioned plans, and quarterly progress.
- **Pending Disclosure Handling:** When no RERA number is stored, displays a calm advisory notice recommending direct verification with the developer and applicable State RERA authority.

## Factual Construction Timeline (`ProjectConstructionSection`)
- Displays strictly documented `possessionStatus` (`Ready to Move`, `Under Construction`, `New Launch`), `launchDate` (if present), `possessionDate` (if present), and `updatedAt`.
- **Zero Synthetic Progress Bars:** Intentionally omits fabricated completion percentages (`/\d+%/` verified absent by automated tests) and explicitly discloses that percentage progress is omitted unless backed by verified quarterly RERA filings.
