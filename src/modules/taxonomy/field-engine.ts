import { z } from "zod";
import {
  ALLOWED_AREA_UNITS,
  type FieldControlTypeValue,
  type FieldDataTypeValue,
  type FieldValidationBounds,
  type FieldVisibilityCondition,
  type ListingPurposeCodeValue,
  fieldVisibilityConditionSchema,
} from "@/validations/taxonomy";

export interface ResolvedFieldOption {
  value: string;
  label: string;
  displayOrder: number;
}

export interface ResolvedPropertyField {
  id: string;
  fieldDefinitionId: string;
  key: string;
  label: string;
  description: string | null;
  groupKey: string;
  sectionName: string;
  dataType: FieldDataTypeValue;
  controlType: FieldControlTypeValue;
  validationSchema: FieldValidationBounds | null;
  unitType: string | null;
  placeholder: string | null;
  helpText: string | null;
  isRequired: boolean;
  isVisible: boolean;
  currentlyVisible: boolean;
  isSearchable: boolean;
  isFilterable: boolean;
  displayOrder: number;
  defaultValue: unknown;
  applicablePurposeCodes: ListingPurposeCodeValue[];
  visibilityCondition: FieldVisibilityCondition | null;
  options: ResolvedFieldOption[];
  schemaVersion: number;
}

export interface PropertyTypeFieldSourceRecord {
  id: string;
  fieldDefinitionId: string;
  applicablePurposeCodes: string[];
  labelOverride: string | null;
  sectionName: string | null;
  isRequired: boolean;
  isVisible: boolean;
  isSearchable: boolean;
  isFilterable: boolean;
  displayOrder: number;
  defaultValue: unknown;
  allowedOptionValues: string[];
  visibilityCondition: unknown;
  schemaVersion: number;
  fieldDefinition: {
    id: string;
    key: string;
    label: string;
    description: string | null;
    groupKey: string;
    dataType: FieldDataTypeValue;
    controlType: FieldControlTypeValue;
    validationSchema: unknown;
    unitType: string | null;
    placeholder: string | null;
    helpText: string | null;
    status: string;
    options: Array<{
      value: string;
      label: string;
      displayOrder: number;
      enabled: boolean;
    }>;
  };
}

export interface DynamicFieldEvaluationContext {
  purpose?: ListingPurposeCodeValue;
  values?: Record<string, unknown>;
}

/**
 * Evaluates a strictly declarative visibility condition AST without any eval or dynamic code execution.
 */
export function evaluateVisibilityCondition(
  rawCondition: unknown,
  context: DynamicFieldEvaluationContext
): boolean {
  if (!rawCondition) return true;
  const parsed = fieldVisibilityConditionSchema.safeParse(rawCondition);
  if (!parsed.success) return true;

  const condition = parsed.data;
  const evaluateRule = (rule: (typeof condition.rules)[number]): boolean => {
    const actualValue =
      rule.source === "purpose"
        ? context.purpose
        : context.values?.[rule.key];

    switch (rule.operator) {
      case "exists":
        return (
          actualValue !== undefined &&
          actualValue !== null &&
          actualValue !== "" &&
          !(Array.isArray(actualValue) && actualValue.length === 0)
        );
      case "eq":
        return actualValue === rule.value;
      case "neq":
        return actualValue !== rule.value;
      case "in": {
        const list = Array.isArray(rule.value) ? rule.value : [rule.value];
        if (Array.isArray(actualValue)) {
          return actualValue.some((entry) => list.includes(entry as string | number | boolean));
        }
        return list.includes(actualValue as string | number | boolean);
      }
      case "not_in": {
        const list = Array.isArray(rule.value) ? rule.value : [rule.value];
        if (Array.isArray(actualValue)) {
          return !actualValue.some((entry) => list.includes(entry as string | number | boolean));
        }
        return !list.includes(actualValue as string | number | boolean);
      }
      case "gt":
        return typeof actualValue === "number" && typeof rule.value === "number" && actualValue > rule.value;
      case "gte":
        return typeof actualValue === "number" && typeof rule.value === "number" && actualValue >= rule.value;
      case "lt":
        return typeof actualValue === "number" && typeof rule.value === "number" && actualValue < rule.value;
      case "lte":
        return typeof actualValue === "number" && typeof rule.value === "number" && actualValue <= rule.value;
      default:
        return true;
    }
  };

  if (condition.match === "ANY") {
    return condition.rules.some(evaluateRule);
  }
  return condition.rules.every(evaluateRule);
}

/**
 * Detects circular or self-referential field visibility dependencies before saving configuration.
 */
export function detectFieldConditionCycle(
  fieldMappings: Array<{
    fieldKey: string;
    visibilityCondition?: FieldVisibilityCondition | null;
  }>
): string | null {
  const knownKeys = new Set(fieldMappings.map((item) => item.fieldKey));
  const adjacency = new Map<string, string[]>();

  for (const mapping of fieldMappings) {
    const deps: string[] = [];
    if (mapping.visibilityCondition) {
      for (const rule of mapping.visibilityCondition.rules) {
        if (rule.source === "field") {
          if (rule.key === mapping.fieldKey) {
            return `Field "${mapping.fieldKey}" cannot depend on itself.`;
          }
          if (!knownKeys.has(rule.key)) {
            return `Field "${mapping.fieldKey}" references unknown field "${rule.key}".`;
          }
          deps.push(rule.key);
        }
      }
    }
    adjacency.set(mapping.fieldKey, deps);
  }

  const visited = new Set<string>();
  const stack = new Set<string>();

  const hasCycle = (node: string): boolean => {
    if (stack.has(node)) return true;
    if (visited.has(node)) return false;
    visited.add(node);
    stack.add(node);
    for (const dep of adjacency.get(node) ?? []) {
      if (hasCycle(dep)) return true;
    }
    stack.delete(node);
    return false;
  };

  for (const key of knownKeys) {
    if (hasCycle(key)) {
      return `Circular conditional visibility dependency detected involving field "${key}".`;
    }
  }

  return null;
}

/**
 * Resolves raw PropertyTypeField rows into sorted, purpose-filtered, condition-evaluated field schemas.
 */
export function resolvePropertyFieldRecords(
  records: readonly PropertyTypeFieldSourceRecord[],
  context: DynamicFieldEvaluationContext & { includeHidden?: boolean } = {}
): ResolvedPropertyField[] {
  const result: ResolvedPropertyField[] = [];

  for (const record of records) {
    const def = record.fieldDefinition;
    if (def.status !== "ACTIVE") continue;
    if (!context.includeHidden && !record.isVisible) continue;

    const applicablePurposes = record.applicablePurposeCodes.filter(
      (code): code is ListingPurposeCodeValue =>
        code === "BUY" || code === "RENT" || code === "LEASE"
    );

    if (
      context.purpose &&
      applicablePurposes.length > 0 &&
      !applicablePurposes.includes(context.purpose)
    ) {
      continue;
    }

    const parsedCondition = record.visibilityCondition
      ? fieldVisibilityConditionSchema.safeParse(record.visibilityCondition)
      : null;
    const visibilityCondition =
      parsedCondition && parsedCondition.success ? parsedCondition.data : null;

    const currentlyVisible = evaluateVisibilityCondition(visibilityCondition, context);

    const enabledOptions = def.options
      .filter((opt) => opt.enabled)
      .filter(
        (opt) =>
          record.allowedOptionValues.length === 0 ||
          record.allowedOptionValues.includes(opt.value)
      )
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((opt) => ({
        value: opt.value,
        label: opt.label,
        displayOrder: opt.displayOrder,
      }));

    const bounds =
      record.fieldDefinition.validationSchema &&
      typeof record.fieldDefinition.validationSchema === "object"
        ? (record.fieldDefinition.validationSchema as FieldValidationBounds)
        : null;

    result.push({
      id: record.id,
      fieldDefinitionId: record.fieldDefinitionId,
      key: def.key,
      label: record.labelOverride ?? def.label,
      description: def.description,
      groupKey: def.groupKey,
      sectionName: record.sectionName ?? def.groupKey,
      dataType: def.dataType,
      controlType: def.controlType,
      validationSchema: bounds,
      unitType: def.unitType,
      placeholder: def.placeholder,
      helpText: def.helpText,
      isRequired: record.isRequired,
      isVisible: record.isVisible,
      currentlyVisible,
      isSearchable: record.isSearchable,
      isFilterable: record.isFilterable,
      displayOrder: record.displayOrder,
      defaultValue: record.defaultValue ?? null,
      applicablePurposeCodes: applicablePurposes,
      visibilityCondition,
      options: enabledOptions,
      schemaVersion: record.schemaVersion,
    });
  }

  return result.sort((a, b) => a.displayOrder - b.displayOrder);
}

function buildZodSchemaForField(field: ResolvedPropertyField): z.ZodTypeAny {
  const bounds = field.validationSchema ?? {};
  const label = field.label;

  let base: z.ZodTypeAny;
  switch (field.dataType) {
    case "STRING": {
      let s = z.string().trim();
      if (bounds.minLength !== undefined) s = s.min(bounds.minLength, `${label} must be at least ${bounds.minLength} characters.`);
      if (bounds.maxLength !== undefined) s = s.max(bounds.maxLength, `${label} cannot exceed ${bounds.maxLength} characters.`);
      else s = s.max(2000, `${label} is too long.`);
      if (field.isRequired) s = s.min(1, `${label} is required.`);
      base = s;
      break;
    }
    case "NUMBER":
    case "DECIMAL":
    case "CURRENCY": {
      let n = z.coerce.number({ invalid_type_error: `${label} must be a valid number.` }).finite();
      if (field.dataType === "NUMBER" || bounds.integer) {
        n = n.int(`${label} must be a whole number.`);
      }
      if (bounds.min !== undefined) n = n.min(bounds.min, `${label} must be at least ${bounds.min}.`);
      else if (field.dataType === "CURRENCY") n = n.nonnegative(`${label} cannot be negative.`);
      if (bounds.max !== undefined) n = n.max(bounds.max, `${label} cannot exceed ${bounds.max}.`);
      base = n;
      break;
    }
    case "BOOLEAN": {
      base = z.boolean({ invalid_type_error: `${label} must be true or false.` });
      break;
    }
    case "DATE": {
      base = z.coerce.date({ invalid_type_error: `${label} must be a valid date.` });
      break;
    }
    case "ENUM": {
      const allowed = new Set(field.options.map((o) => o.value));
      base = z
        .string()
        .trim()
        .refine(
          (val) => allowed.size === 0 || allowed.has(val),
          `${label} contains an unsupported option.`
        );
      break;
    }
    case "ENUM_ARRAY": {
      const allowed = new Set(field.options.map((o) => o.value));
      let arr = z.array(
        z
          .string()
          .trim()
          .refine(
            (val) => allowed.size === 0 || allowed.has(val),
            `${label} contains an unsupported option.`
          )
      );
      if (field.isRequired) {
        arr = arr.min(1, `Select at least one option for ${label}.`);
      }
      base = arr;
      break;
    }
    case "RANGE": {
      base = z
        .object({
          min: z.coerce.number().finite().optional(),
          max: z.coerce.number().finite().optional(),
        })
        .strict()
        .refine(
          (v) => v.min === undefined || v.max === undefined || v.max >= v.min,
          `${label} maximum must be greater than or equal to minimum.`
        );
      break;
    }
    case "AREA": {
      const unitAllowlist = bounds.allowedUnits?.length
        ? bounds.allowedUnits
        : [...ALLOWED_AREA_UNITS];
      base = z
        .object({
          value: z.coerce
            .number({ invalid_type_error: `${label} area must be a number.` })
            .positive(`${label} area must be greater than zero.`)
            .max(bounds.max ?? 100_000_000, `${label} exceeds maximum supported area.`),
          unit: z
            .string()
            .trim()
            .refine((u) => (unitAllowlist as readonly string[]).includes(u), `Unsupported area unit for ${label}.`)
            .default(field.unitType ?? "SQFT"),
        })
        .strict();
      break;
    }
  }

  return field.isRequired ? base : base.optional().nullable();
}

export interface DynamicValidationResult {
  valid: boolean;
  sanitizedValues: Record<string, unknown>;
  fieldErrors: Record<string, string>;
}

/**
 * Validates dynamic property attribute values against the resolved schema for a PropertyType + Purpose.
 * Hidden / non-applicable fields are ignored rather than failing required checks.
 */
export function validateDynamicFieldValues(
  fields: readonly ResolvedPropertyField[],
  purpose: ListingPurposeCodeValue,
  rawValues: Record<string, unknown>
): DynamicValidationResult {
  const sanitizedValues: Record<string, unknown> = {};
  const fieldErrors: Record<string, string> = {};

  for (const field of fields) {
    if (
      field.applicablePurposeCodes.length > 0 &&
      !field.applicablePurposeCodes.includes(purpose)
    ) {
      continue;
    }

    const visible = evaluateVisibilityCondition(field.visibilityCondition, {
      purpose,
      values: rawValues,
    });
    if (!visible) {
      continue;
    }

    const candidate = rawValues[field.key];
    const isMissing =
      candidate === undefined ||
      candidate === null ||
      candidate === "" ||
      (Array.isArray(candidate) && candidate.length === 0);

    if (isMissing) {
      if (field.isRequired) {
        fieldErrors[field.key] = `${field.label} is required.`;
      }
      continue;
    }

    const validator = buildZodSchemaForField(field);
    const check = validator.safeParse(candidate);
    if (!check.success) {
      fieldErrors[field.key] =
        check.error.issues[0]?.message ?? `${field.label} has an invalid value.`;
    } else if (check.data !== undefined && check.data !== null) {
      sanitizedValues[field.key] = check.data;
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    sanitizedValues,
    fieldErrors,
  };
}
