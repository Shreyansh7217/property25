# 09 — Category-Specific Field Mapping

Preserved across `PropertyPostingWizard`, `DynamicPropertyFieldsStep` (`src/components/posting/dynamic-property-fields-step.tsx`), `resolveListingKind()`, and enforced in `OwnerPropertyCockpit`:

| Category / Kind | Displayed & Editable Attributes | Intentionally Suppressed Attributes |
| --- | --- | --- |
| **Residential (`APARTMENT`, `VILLA`, `BUILDER_FLOOR`)** | Bedrooms (`BHK` / Studio), Bathrooms, Balconies, Carpet/Built-up/Super Built-up Area (`sq.ft.`), Floor / Total Floors, Furnishing, Facing, Possession Status, Parking, Property Age, RERA | Plot-only dimensions |
| **Commercial (`OFFICE`, `RETAIL`, `WAREHOUSE`)** | Commercial subtype, Usable/Carpet/Built-up Area, Floor, Fit-out / Furnishing status, Dynamic taxonomy fields (`validateDynamicFieldValues`), Parking | Residential `BHK` labels |
| **Plots & Land (`RESIDENTIAL_PLOT`, `COMMERCIAL_LAND`)** | Plot Area (`sq.ft.`), Price / sq.ft., Possession Status, Dynamic land attributes (dimensions, road width, facing, boundary) | `BHK`, Bathrooms, Furnishing (explicitly guarded in `OwnerPropertyCockpit` and asserted in `tests/phase37-owner-property-management.test.tsx`) |
