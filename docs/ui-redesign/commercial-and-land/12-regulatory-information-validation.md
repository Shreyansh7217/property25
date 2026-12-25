# 12 — Regulatory Information Validation

## Regulatory Honesty Principles Applied Across Phase 22
Property25 enforces strict statutory accuracy across all commercial, industrial, coworking, and land interfaces:

1. **Zero Fabricated Approvals:**
   - The UI NEVER generates synthetic RERA numbers, Occupancy Certificates (OC), Completion Certificates (CC), Fire NOC badges, MIDC/RIICO/SIDC approvals, Pollution Control Board (PCB) clearances, or CLU/NA conversion stamps.
   - All approval identifiers rendered on listings reflect strictly advertiser-submitted fields (`reraNumber`, `approval_details`, `industrial_approvals`).
2. **Category-Specific Due-Diligence Advisories:**
   - **Commercial Hub & PDP:** `"Verify commercial zoning, OC, and lease covenants before signing"` — advises confirming carpet vs super built-up area, fit-out status, workstation counts, lock-in clauses, Occupancy Certificates, Fire NOCs, and municipal trade eligibility independently.
   - **Industrial / Warehouse Hub & PDP:** `"Independently confirm industrial clearances and structural capacity"` — advises verifying clear height, floor loading (`MT/sq.m`), sanctioned `kVA/kW` load, Fire NOC, and Pollution Board consents independently.
   - **Coworking Hub & PDP:** `"Confirm seat inclusions, lock-in period & GST billing"` — advises verifying meeting room credits, parking allocation, lock-in duration, and applicable GST directly with the operator.
   - **Land & Plots Hub & PDP:** `"Verify zoning, title deeds & statutory land conversion independently"` — explicitly states that **agricultural or farm land cannot automatically be used for residential or commercial construction without formal CLU / NA conversion approval from the local revenue authority**.
3. **Non-Cadastral Plot Dimension Disclosure (`PlotDimensionsSummary`):**
   - Rendered only when actual `plot_dimensions` exist in listing metadata, always accompanied by: `"Dimensions reflect advertiser disclosure and are not a certified cadastral survey or revenue map."`
4. **Illustrative Category Photography Attribution:**
   - Every commercial, industrial, coworking, and land visual subtype grid explicitly states: `"Category visuals illustrate typical asset classes and do not represent photographs of specific individual listings."`
