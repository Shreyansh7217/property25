"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  evaluateVisibilityCondition,
  type ResolvedPropertyField,
} from "@/modules/taxonomy/field-engine";
import { resolveListingKind } from "@/lib/property/card-specs";
import type { PropertyCategoryValue, PropertyTypeValue, TransactionTypeValue } from "@/validations/search";

export interface DynamicPropertyFieldsStepProps {
  transactionType: TransactionTypeValue;
  category: PropertyCategoryValue;
  propertyType: PropertyTypeValue;
  listingPurposeCode: "BUY" | "RENT" | "LEASE";
  resolvedFields: ResolvedPropertyField[];
  loadingSchema: boolean;
  coreSpecs: {
    bedrooms: string;
    bathrooms: string;
    balconies: string;
    carpetAreaSqft: string;
    builtUpAreaSqft: string;
    superBuiltUpAreaSqft: string;
    plotAreaSqft: string;
    floorNumber: string;
    totalFloors: string;
    coveredParkingCount: string;
    openParkingCount: string;
    furnishingStatus: string;
    facing: string;
    propertyAgeYears: string;
  };
  onCoreSpecChange: (field: keyof DynamicPropertyFieldsStepProps["coreSpecs"], value: string) => void;
  dynamicValues: Record<string, unknown>;
  onDynamicValueChange: (key: string, value: unknown) => void;
}

const CORE_MANAGED_KEYS = new Set([
  "bhk_config",
  "bedrooms",
  "bathrooms",
  "balconies",
  "carpet_area",
  "carpet_area_sqft",
  "built_up_area",
  "built_up_area_sqft",
  "super_built_up_area",
  "plot_area",
  "plot_area_sqft",
  "floor_number",
  "total_floors",
  "covered_parking",
  "open_parking",
  "furnishing",
  "furnishing_status",
  "facing",
  "facing_direction",
  "possession_status",
  "property_age",
  "sale_price",
  "monthly_rent",
  "security_deposit",
  "available_from",
  "amenities",
]);

export function DynamicPropertyFieldsStep({
  transactionType,
  category,
  propertyType,
  listingPurposeCode,
  resolvedFields,
  loadingSchema,
  coreSpecs,
  onCoreSpecChange,
  dynamicValues,
  onDynamicValueChange,
}: DynamicPropertyFieldsStepProps) {
  const { isPlot, isPg, isCommercial, isResidential } = resolveListingKind({
    transactionType,
    category,
    propertyType,
  });

  // Group non-core dynamic fields cleanly by sectionName while evaluating live visibility AST
  const visibleDynamicFields = React.useMemo(() => {
    return resolvedFields.filter((field) => {
      if (!field.isVisible) return false;
      if (CORE_MANAGED_KEYS.has(field.key)) return false;
      return evaluateVisibilityCondition(field.visibilityCondition, {
        purpose: listingPurposeCode,
        values: dynamicValues,
      });
    });
  }, [resolvedFields, listingPurposeCode, dynamicValues]);

  const sections = React.useMemo(() => {
    const map = new Map<string, ResolvedPropertyField[]>();
    for (const field of visibleDynamicFields) {
      const sec = field.sectionName || field.groupKey || "Additional Specifications";
      const list = map.get(sec) ?? [];
      list.push(field);
      map.set(sec, list);
    }
    return Array.from(map.entries());
  }, [visibleDynamicFields]);

  return (
    <div className="space-y-6">
      {/* Core Asset-Appropriate Structural Specifications */}
      <div className="rounded-xl border border-border bg-warm/50 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Core Dimensions &amp; Configuration
          </h3>
          <Badge variant="outline" className="bg-surface text-xs">
            Adapted for {propertyType.replaceAll("_", " ")}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {isResidential ? (
            <>
              <div>
                <label
                  htmlFor="spec-bedrooms"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Bedrooms / BHK (0 = 1 RK / Studio)
                </label>
                <Input
                  id="spec-bedrooms"
                  type="number"
                  min={0}
                  max={20}
                  value={coreSpecs.bedrooms}
                  onChange={(e) => onCoreSpecChange("bedrooms", e.target.value)}
                  placeholder="e.g. 3"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-bathrooms"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Bathrooms
                </label>
                <Input
                  id="spec-bathrooms"
                  type="number"
                  min={0}
                  max={20}
                  value={coreSpecs.bathrooms}
                  onChange={(e) => onCoreSpecChange("bathrooms", e.target.value)}
                  placeholder="e.g. 3"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-balconies"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Balconies
                </label>
                <Input
                  id="spec-balconies"
                  type="number"
                  min={0}
                  max={15}
                  value={coreSpecs.balconies}
                  onChange={(e) => onCoreSpecChange("balconies", e.target.value)}
                  placeholder="e.g. 2"
                />
              </div>
            </>
          ) : null}

          {isCommercial ? (
            <div>
              <label
                htmlFor="spec-bathrooms"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Washrooms
              </label>
              <Input
                id="spec-bathrooms"
                type="number"
                min={0}
                max={20}
                value={coreSpecs.bathrooms}
                onChange={(e) => onCoreSpecChange("bathrooms", e.target.value)}
                placeholder="e.g. 2"
              />
            </div>
          ) : null}

          {isPlot ? (
            <div>
              <label
                htmlFor="spec-plot-area"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Plot / Land Area (sq.ft.) *
              </label>
              <Input
                id="spec-plot-area"
                type="number"
                min={50}
                step="any"
                value={coreSpecs.plotAreaSqft}
                onChange={(e) => onCoreSpecChange("plotAreaSqft", e.target.value)}
                placeholder="e.g. 2400"
              />
              {Number(coreSpecs.plotAreaSqft) > 0 ? (
                <p className="mt-1 text-xs font-medium text-slate-blue-700 tabular-nums">
                  ≈ {(Number(coreSpecs.plotAreaSqft) / 9).toLocaleString("en-IN", { maximumFractionDigits: 1 })} sq.yd.
                  {Number(coreSpecs.plotAreaSqft) >= 4356
                    ? ` · ${(Number(coreSpecs.plotAreaSqft) / 43560).toFixed(2)} acres`
                    : ""}
                </p>
              ) : null}
            </div>
          ) : null}

          {!isPlot && !isPg ? (
            <>
              <div>
                <label
                  htmlFor="spec-carpet-area"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Carpet Area (sq.ft.)
                </label>
                <Input
                  id="spec-carpet-area"
                  type="number"
                  min={50}
                  step="any"
                  value={coreSpecs.carpetAreaSqft}
                  onChange={(e) => onCoreSpecChange("carpetAreaSqft", e.target.value)}
                  placeholder="e.g. 1450"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-builtup-area"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Built-up Area (sq.ft.)
                </label>
                <Input
                  id="spec-builtup-area"
                  type="number"
                  min={50}
                  step="any"
                  value={coreSpecs.builtUpAreaSqft}
                  onChange={(e) => onCoreSpecChange("builtUpAreaSqft", e.target.value)}
                  placeholder="e.g. 1700"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-sba-area"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Super Built-up Area (sq.ft.)
                </label>
                <Input
                  id="spec-sba-area"
                  type="number"
                  min={50}
                  step="any"
                  value={coreSpecs.superBuiltUpAreaSqft}
                  onChange={(e) =>
                    onCoreSpecChange("superBuiltUpAreaSqft", e.target.value)
                  }
                  placeholder="e.g. 1950"
                />
              </div>
            </>
          ) : null}

          {!isPlot && !isPg ? (
            <>
              <div>
                <label
                  htmlFor="spec-floor"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Floor Number (-2 Basement, 0 Ground)
                </label>
                <Input
                  id="spec-floor"
                  type="number"
                  min={-3}
                  max={150}
                  value={coreSpecs.floorNumber}
                  onChange={(e) => onCoreSpecChange("floorNumber", e.target.value)}
                  placeholder="e.g. 7"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-total-floors"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Total Floors in Building
                </label>
                <Input
                  id="spec-total-floors"
                  type="number"
                  min={1}
                  max={150}
                  value={coreSpecs.totalFloors}
                  onChange={(e) => onCoreSpecChange("totalFloors", e.target.value)}
                  placeholder="e.g. 20"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-covered-parking"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Covered Parking Bays
                </label>
                <Input
                  id="spec-covered-parking"
                  type="number"
                  min={0}
                  max={100}
                  value={coreSpecs.coveredParkingCount}
                  onChange={(e) =>
                    onCoreSpecChange("coveredParkingCount", e.target.value)
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="spec-open-parking"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Open Parking Bays
                </label>
                <Input
                  id="spec-open-parking"
                  type="number"
                  min={0}
                  max={100}
                  value={coreSpecs.openParkingCount}
                  onChange={(e) =>
                    onCoreSpecChange("openParkingCount", e.target.value)
                  }
                />
              </div>
            </>
          ) : null}

          {!isPlot ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                {isCommercial ? "Fit-out Condition" : "Furnishing Status"}
              </label>
              <Select
                value={coreSpecs.furnishingStatus || "NONE"}
                onValueChange={(v) =>
                  onCoreSpecChange("furnishingStatus", v === "NONE" ? "" : v)
                }
              >
                <SelectTrigger aria-label={isCommercial ? "Fit-out Condition" : "Furnishing Status"}>
                  <SelectValue placeholder="Select furnishing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not Specified</SelectItem>
                  <SelectItem value="UNFURNISHED">Unfurnished</SelectItem>
                  <SelectItem value="SEMI_FURNISHED">Semi-Furnished</SelectItem>
                  <SelectItem value="FULLY_FURNISHED">Fully Furnished</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Facing Direction
            </label>
            <Select
              value={coreSpecs.facing || "NONE"}
              onValueChange={(v) => onCoreSpecChange("facing", v === "NONE" ? "" : v)}
            >
              <SelectTrigger aria-label="Facing Direction">
                <SelectValue placeholder="Select orientation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Not Specified</SelectItem>
                <SelectItem value="NORTH">North</SelectItem>
                <SelectItem value="EAST">East</SelectItem>
                <SelectItem value="SOUTH">South</SelectItem>
                <SelectItem value="WEST">West</SelectItem>
                <SelectItem value="NORTH_EAST">North-East</SelectItem>
                <SelectItem value="NORTH_WEST">North-West</SelectItem>
                <SelectItem value="SOUTH_EAST">South-East</SelectItem>
                <SelectItem value="SOUTH_WEST">South-West</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isPlot ? (
            <div>
              <label
                htmlFor="spec-age"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Property Age (Years, 0 = New)
              </label>
              <Input
                id="spec-age"
                type="number"
                min={0}
                max={150}
                value={coreSpecs.propertyAgeYears}
                onChange={(e) => onCoreSpecChange("propertyAgeYears", e.target.value)}
                placeholder="e.g. 2"
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Dynamic Taxonomy-Configured Fields from Prompt 05 Engine */}
      {loadingSchema ? (
        <p className="text-xs text-muted-foreground">
          Loading the fields for this property type…
        </p>
      ) : (
        sections.map(([sectionName, fields]) => (
          <div
            key={sectionName}
            className="rounded-xl border border-border bg-surface p-4 sm:p-5"
          >
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {sectionName.replaceAll("_", " ")}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((field) => {
                const rawVal = dynamicValues[field.key];
                const labelText = field.isRequired ? `${field.label} *` : field.label;

                if (field.dataType === "BOOLEAN" || field.controlType === "TOGGLE") {
                  return (
                    <label
                      key={field.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-muted/30 px-3 py-2.5 text-sm"
                    >
                      <Checkbox
                        checked={Boolean(rawVal)}
                        onCheckedChange={(checked) =>
                          onDynamicValueChange(field.key, Boolean(checked))
                        }
                      />
                      <span>{labelText}</span>
                    </label>
                  );
                }

                if (field.controlType === "SELECT" && field.options.length > 0) {
                  return (
                    <div key={field.id}>
                      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        {labelText}
                      </label>
                      <Select
                        value={typeof rawVal === "string" && rawVal ? rawVal : "NONE"}
                        onValueChange={(v) =>
                          onDynamicValueChange(field.key, v === "NONE" ? undefined : v)
                        }
                      >
                        <SelectTrigger aria-label={labelText}>
                          <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Select…</SelectItem>
                          {field.options.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                }

                if (field.controlType === "MULTI_SELECT" && field.options.length > 0) {
                  const selected = Array.isArray(rawVal)
                    ? rawVal.map(String)
                    : [];
                  return (
                    <div key={field.id} className="sm:col-span-2 lg:col-span-3">
                      <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                        {labelText}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {field.options.map((opt) => {
                          const isChecked = selected.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={isChecked}
                              onClick={() => {
                                const next = isChecked
                                  ? selected.filter((v) => v !== opt.value)
                                  : [...selected, opt.value];
                                onDynamicValueChange(field.key, next);
                              }}
                              className={
                                isChecked
                                  ? "rounded-lg border border-primary bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary"
                                  : "rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-warm/50"
                              }
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                if (field.dataType === "AREA") {
                  const areaObj =
                    rawVal && typeof rawVal === "object"
                      ? (rawVal as { value?: number; unit?: string })
                      : {};
                  return (
                    <div key={field.id}>
                      <label htmlFor="dynamic-property-fields-step" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        {labelText} ({areaObj.unit || field.unitType || "SQFT"})
                      </label>
                      <Input id="dynamic-property-fields-step"
                        type="number"
                        min={1}
                        step="any"
                        value={areaObj.value ?? ""}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          onDynamicValueChange(
                            field.key,
                            e.target.value && Number.isFinite(num)
                              ? { value: num, unit: areaObj.unit || field.unitType || "SQFT" }
                              : undefined
                          );
                        }}
                        placeholder={field.placeholder || "Enter area"}
                      />
                    </div>
                  );
                }

                const isNumeric =
                  field.dataType === "NUMBER" ||
                  field.dataType === "DECIMAL" ||
                  field.dataType === "CURRENCY";

                return (
                  <div key={field.id}>
                    <label
                      htmlFor={`dyn-${field.key}`}
                      className="mb-1.5 block text-xs font-medium text-muted-foreground"
                    >
                      {labelText}
                      {field.unitType ? ` (${field.unitType})` : ""}
                    </label>
                    <Input
                      id={`dyn-${field.key}`}
                      type={
                        field.dataType === "DATE"
                          ? "date"
                          : isNumeric
                            ? "number"
                            : "text"
                      }
                      value={
                        typeof rawVal === "string" || typeof rawVal === "number"
                          ? String(rawVal)
                          : ""
                      }
                      onChange={(e) => {
                        if (e.target.value === "") {
                          onDynamicValueChange(field.key, undefined);
                          return;
                        }
                        onDynamicValueChange(
                          field.key,
                          isNumeric ? Number(e.target.value) : e.target.value
                        );
                      }}
                      placeholder={field.placeholder || ""}
                    />
                    {field.helpText ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {field.helpText}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
