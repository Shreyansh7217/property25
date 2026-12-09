# Dynamic Property Field Engine

## Overview

BhumiSetu separates **global reusable field definitions** (`PropertyFieldDefinition`) from **per-subtype field mappings** (`PropertyTypeField`). This enables future Prompt 6 (Search Filters), Prompt 8 (Property Details), Prompt 9 (Property Posting), and Prompt 15 (Listing Management) to share one authoritative schema without duplicating validation or hardcoding form logic per subtype.

All schema evaluation happens through `src/modules/taxonomy/field-engine.ts` and `src/validations/taxonomy.ts`. **Zero dynamic code execution (`eval`, `new Function`, DB scripts) is allowed.**

---

## 1. Data Model

- `PropertyFieldDefinition`:
  - `key`: snake_case immutable identifier (e.g., `bhk_configuration`, `carpet_area`, `sharing_type`, `ceiling_height_ft`)
  - `label`, `description`, `helpText`, `placeholder`
  - `groupKey` (`ALLOWED_FIELD_GROUPS`): `CONFIGURATION`, `AREA_DIMENSIONS`, `BUILDING_FLOOR`, `PRICING_TERMS`, `SPECIFICATIONS`, `APPROVALS_LEGAL`, `FACILITIES_AMENITIES`, `RULES_AVAILABILITY`, `GENERAL`
  - `dataType` (`FieldDataType`): `STRING`, `NUMBER`, `DECIMAL`, `BOOLEAN`, `DATE`, `ENUM`, `ENUM_ARRAY`, `RANGE`, `AREA`, `CURRENCY`
  - `controlType` (`FieldControlType`): `TEXT`, `TEXTAREA`, `NUMBER`, `DECIMAL`, `SELECT`, `MULTI_SELECT`, `BOOLEAN`, `TOGGLE`, `DATE`, `RANGE`, `AREA_MEASUREMENT`, `CURRENCY`
  - `validationSchema`: Strictly typed JSON conforming to `fieldValidationBoundsSchema` (`min`, `max`, `minLength`, `maxLength`, `integer`, `step`, `allowedUnits`)
  - `unitType`: e.g., `SQFT`, `INR`, `MONTHS`, `FT`, `KVA`
- `PropertyFieldOption`:
  - Ordered discrete options (`value`, `label`, `displayOrder`, `enabled`) for `ENUM` and `ENUM_ARRAY` definitions.
- `PropertyTypeField`:
  - Binds a `PropertyFieldDefinition` to a `PropertyTypeDefinition`, specifying `applicablePurposeCodes`, `labelOverride`, `sectionName`, `isRequired`, `isVisible`, `isSearchable`, `isFilterable`, `displayOrder`, `defaultValue`, `allowedOptionValues`, `visibilityCondition`, and `schemaVersion`.

---

## 2. Type Compatibility Matrix

Enforced server-side via `DATA_TYPE_CONTROL_COMPATIBILITY` in `src/validations/taxonomy.ts`:

| `FieldDataType` | Permitted `FieldControlType` |
|---|---|
| `STRING` | `TEXT`, `TEXTAREA` |
| `NUMBER` | `NUMBER` |
| `DECIMAL` | `DECIMAL` |
| `BOOLEAN` | `BOOLEAN`, `TOGGLE` |
| `DATE` | `DATE` |
| `ENUM` | `SELECT` |
| `ENUM_ARRAY` | `MULTI_SELECT` |
| `RANGE` | `RANGE` |
| `AREA` | `AREA_MEASUREMENT` |
| `CURRENCY` | `CURRENCY` |

---

## 3. Declarative Conditional Rules & Cycle Guard

Visibility dependencies use `fieldVisibilityConditionSchema` (`src/validations/taxonomy.ts`):

```json
{
  "match": "ALL",
  "rules": [
    { "source": "purpose", "key": "listing_purpose", "operator": "in", "value": ["RENT", "LEASE"] }
  ]
}
```

- Supported `source`: `"purpose"` | `"field"`
- Supported `operator`: `"eq"`, `"neq"`, `"in"`, `"not_in"`, `"exists"`, `"gt"`, `"gte"`, `"lt"`, `"lte"`
- `detectFieldConditionCycle` rejects self-references or cyclical field dependency graphs before any configuration save.
- `evaluateVisibilityCondition` evaluates rules isomorphically in both API validation and React UI previews.

---

## 4. Field Resolution & Runtime Validation

### Resolution (`getPropertyFieldSchema` / `getPropertyFields`)

Located in `src/modules/taxonomy/service.ts` and exposed at `GET /api/taxonomy/fields?propertyTypeId=...&purpose=...` (or `?type=<slug|code>&purpose=...`):

1. Resolves the active `PropertyTypeDefinition` and eligible `ListingPurpose` codes (`PropertyTypePurpose` -> fallback to `PropertyCategoryPurpose`).
2. Filters `PropertyTypeField` entries whose `applicablePurposeCodes` include the selected purpose (or are empty/all-purpose).
3. Evaluates `visibilityCondition` against `{ purpose, values }` to compute `currentlyVisible`.
4. Intersects `PropertyFieldOption` rows with `allowedOptionValues` (when present).

### Server-Side Payload Validation (`validateDynamicFieldValues`)

Located in `src/modules/taxonomy/field-engine.ts` and exercised via `POST /api/admin/taxonomy/fields/validate-preview`:

- Requires fields where `isVisible && currentlyVisible && isRequired`.
- Checks numeric bounds (`min`, `max`, `integer`), string length bounds (`minLength`, `maxLength`), valid `DATE` ISO strings, valid `AREA_MEASUREMENT` `{ value, unit }` against `ALLOWED_AREA_UNITS`, `RANGE` `{ min, max }` ordering, and option membership for `ENUM` / `ENUM_ARRAY`.
- Hidden/irrelevant fields (`currentlyVisible === false`) do not trigger required-field failures.

---

## 5. Schema Versioning & Forward Compatibility

- `Property.fieldSchemaVersion` (default `1`) and `PropertyTypeField.schemaVersion` track structural configuration generations alongside `Property.dynamicAttributes` (`Json`).
- When admins update a subtype's field configuration in `upsertPropertyTypeFieldConfiguration`, persisted mappings preserve existing field `key` identifiers and do not mutate historical `Property.dynamicAttributes` rows, ensuring past listings remain readable across schema revisions.


## 6. Prompt 09 Posting Submission & Core Spec Hydration

- In `/post-property` (`DynamicPropertyFieldsStep`), `CORE_MANAGED_KEYS` prevents duplicate form inputs for fields already captured cleanly in Step 4 Core Specs (`bedrooms`, `bathrooms`, `carpet_area`, `floor_number`, `furnishing_status`) or Step 5 Pricing (`sale_price`, `monthly_rent`, `security_deposit`, `possession_status`, `available_from`).
- On save/submit in `saveOrSubmitPropertyListing` (`src/modules/properties/posting-service.ts`), core Step 4/5 values are hydrated automatically into `dynamicAttributes` (including `{ value, unit: "SQFT" }` conversion for `AREA` definitions and inferred `bhk_config` when unspecified) before executing `validateDynamicFieldValues` on `SUBMIT`.
- Draft saves (`mode: "DRAFT"`) validate types/formats cleanly without blocking incomplete required fields.
