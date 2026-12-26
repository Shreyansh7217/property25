"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminPropertySubnav } from "@/components/admin/property-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  resolvePropertyFieldRecords,
  type PropertyTypeFieldSourceRecord,
} from "@/modules/taxonomy/field-engine";
import {
  ALLOWED_FIELD_GROUPS,
  DATA_TYPE_CONTROL_COMPATIBILITY,
  type ConditionOperatorValue,
  type FieldControlTypeValue,
  type FieldDataTypeValue,
  type FieldVisibilityCondition,
  type ListingPurposeCodeValue,
} from "@/validations/taxonomy";
import { cn } from "@/lib/utils/cn";

interface CategorySummary {
  id: string;
  code: string;
  name: string;
}

interface PropertyTypeSummary {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  slug: string;
  schemaVersion: number;
  status: string;
  category: CategorySummary;
  purposes: Array<{ purpose: { code: ListingPurposeCodeValue; name: string } }>;
  _count: { fields: number };
}

interface FieldDefinitionRecord {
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
    id: string;
    value: string;
    label: string;
    displayOrder: number;
    enabled: boolean;
  }>;
}

interface EditableFieldMapping {
  fieldDefinitionId: string;
  fieldDefinition: FieldDefinitionRecord;
  applicablePurposeCodes: ListingPurposeCodeValue[];
  labelOverride: string;
  sectionName: string;
  isRequired: boolean;
  isVisible: boolean;
  isSearchable: boolean;
  isFilterable: boolean;
  displayOrder: number;
  defaultValue: string | number | boolean | string[] | null;
  allowedOptionValues: string[];
  visibilityCondition: FieldVisibilityCondition | null;
}

export function FieldConfigurationsConsole({
  initialTypeId,
}: {
  initialTypeId?: string;
}) {
  const [categories, setCategories] = React.useState<CategorySummary[]>([]);
  const [types, setTypes] = React.useState<PropertyTypeSummary[]>([]);
  const [definitions, setDefinitions] = React.useState<FieldDefinitionRecord[]>([]);

  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [typeSearch, setTypeSearch] = React.useState("");
  const [selectedTypeId, setSelectedTypeId] = React.useState<string>(initialTypeId ?? "");

  const [selectedTypeDetail, setSelectedTypeDetail] = React.useState<PropertyTypeSummary | null>(null);
  const [mappings, setMappings] = React.useState<EditableFieldMapping[]>([]);
  const [selectedFieldIndex, setSelectedFieldIndex] = React.useState<number>(0);
  const [dirty, setDirty] = React.useState(false);

  const [rightTab, setRightTab] = React.useState<"settings" | "preview">("settings");
  const [previewPurpose, setPreviewPurpose] = React.useState<ListingPurposeCodeValue>("BUY");
  const [previewValues, setPreviewValues] = React.useState<Record<string, unknown>>({});
  const [previewValidationMsg, setPreviewValidationMsg] = React.useState<{
    ok: boolean;
    text: string;
    fieldErrors?: Record<string, string>;
  } | null>(null);

  const [addFieldId, setAddFieldId] = React.useState("");
  const [createDefOpen, setCreateDefOpen] = React.useState(false);
  const [newDefForm, setNewDefForm] = React.useState({
    key: "",
    label: "",
    description: "",
    groupKey: "SPECIFICATIONS" as (typeof ALLOWED_FIELD_GROUPS)[number],
    dataType: "STRING" as FieldDataTypeValue,
    controlType: "TEXT" as FieldControlTypeValue,
    unitType: "",
    placeholder: "",
    optionsText: "",
  });

  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const loadTypeConfig = React.useCallback(async (typeId: string) => {
    if (!typeId) return;
    setError("");
    setPreviewValidationMsg(null);
    try {
      const res = await fetch(
        `/api/admin/taxonomy/fields/configurations/${encodeURIComponent(typeId)}`,
        { cache: "no-store" }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not load field configuration.");

      setSelectedTypeDetail(body);
      const loadedMappings: EditableFieldMapping[] = (body.fields ?? []).map(
        (f: PropertyTypeFieldSourceRecord & { fieldDefinition: FieldDefinitionRecord }, idx: number) => ({
          fieldDefinitionId: f.fieldDefinitionId,
          fieldDefinition: f.fieldDefinition,
          applicablePurposeCodes: (f.applicablePurposeCodes ?? []) as ListingPurposeCodeValue[],
          labelOverride: f.labelOverride ?? "",
          sectionName: f.sectionName ?? "",
          isRequired: f.isRequired,
          isVisible: f.isVisible,
          isSearchable: f.isSearchable,
          isFilterable: f.isFilterable,
          displayOrder: idx,
          defaultValue: (f.defaultValue as EditableFieldMapping["defaultValue"]) ?? null,
          allowedOptionValues: f.allowedOptionValues ?? [],
          visibilityCondition: (f.visibilityCondition as FieldVisibilityCondition | null) ?? null,
        })
      );
      setMappings(loadedMappings);
      setSelectedFieldIndex(0);
      setDirty(false);
      setPreviewValues({});
      const firstPurpose = body.purposes?.[0]?.purpose?.code ?? "BUY";
      setPreviewPurpose(firstPurpose);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load configuration.");
    }
  }, []);

  const loadBootstrap = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [catRes, typeRes, defRes] = await Promise.all([
        fetch("/api/admin/taxonomy/categories?pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/taxonomy/types?pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/taxonomy/fields/definitions", { cache: "no-store" }),
      ]);
      const [catBody, typeBody, defBody] = await Promise.all([
        catRes.json(),
        typeRes.json(),
        defRes.json(),
      ]);
      if (!catRes.ok) throw new Error(catBody.message ?? "Failed to load categories.");
      if (!typeRes.ok) throw new Error(typeBody.message ?? "Failed to load types.");
      if (!defRes.ok) throw new Error(defBody.message ?? "Failed to load field definitions.");

      setCategories(catBody.items ?? []);
      const typeItems: PropertyTypeSummary[] = typeBody.items ?? [];
      setTypes(typeItems);
      setDefinitions(defBody.items ?? []);

      const targetId =
        initialTypeId && typeItems.some((t) => t.id === initialTypeId)
          ? initialTypeId
          : typeItems[0]?.id ?? "";
      if (targetId) {
        setSelectedTypeId(targetId);
        await loadTypeConfig(targetId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize field studio.");
    } finally {
      setLoading(false);
    }
  }, [initialTypeId, loadTypeConfig]);

  React.useEffect(() => {
    void loadBootstrap();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredTypes = React.useMemo(() => {
    const q = typeSearch.trim().toLowerCase();
    return types.filter((t) => {
      if (categoryFilter !== "ALL" && t.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
      );
    });
  }, [types, categoryFilter, typeSearch]);

  const unassignedDefinitions = React.useMemo(() => {
    const assignedIds = new Set(mappings.map((m) => m.fieldDefinitionId));
    return definitions.filter((d) => d.status === "ACTIVE" && !assignedIds.has(d.id));
  }, [definitions, mappings]);

  const activeMapping = mappings[selectedFieldIndex] ?? null;

  const updateActiveMapping = (patch: Partial<EditableFieldMapping>) => {
    setMappings((prev) =>
      prev.map((item, idx) =>
        idx === selectedFieldIndex ? { ...item, ...patch } : item
      )
    );
    setDirty(true);
  };

  const handleAddField = () => {
    if (!addFieldId) return;
    const def = definitions.find((d) => d.id === addFieldId);
    if (!def) return;
    const nextItem: EditableFieldMapping = {
      fieldDefinitionId: def.id,
      fieldDefinition: def,
      applicablePurposeCodes: [],
      labelOverride: "",
      sectionName: "",
      isRequired: false,
      isVisible: true,
      isSearchable: true,
      isFilterable: true,
      displayOrder: mappings.length,
      defaultValue: null,
      allowedOptionValues: [],
      visibilityCondition: null,
    };
    setMappings((prev) => [...prev, nextItem]);
    setSelectedFieldIndex(mappings.length);
    setAddFieldId("");
    setDirty(true);
  };

  const moveField = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= mappings.length) return;
    const next = [...mappings];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item!);
    setMappings(next.map((m, idx) => ({ ...m, displayOrder: idx })));
    setSelectedFieldIndex(target);
    setDirty(true);
  };

  const removeField = (index: number) => {
    setMappings((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((m, idx) => ({ ...m, displayOrder: idx }))
    );
    setSelectedFieldIndex((prev) => Math.max(0, prev > index ? prev - 1 : prev));
    setDirty(true);
  };

  const saveConfiguration = async () => {
    if (!selectedTypeId || !selectedTypeDetail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        expectedSchemaVersion: selectedTypeDetail.schemaVersion,
        fields: mappings.map((m, idx) => ({
          fieldDefinitionId: m.fieldDefinitionId,
          applicablePurposeCodes: m.applicablePurposeCodes,
          labelOverride: m.labelOverride.trim() || null,
          sectionName: m.sectionName.trim() || null,
          isRequired: m.isRequired,
          isVisible: m.isVisible,
          isSearchable: m.isSearchable,
          isFilterable: m.isFilterable,
          displayOrder: idx,
          defaultValue: m.defaultValue === "" ? null : m.defaultValue,
          allowedOptionValues: m.allowedOptionValues,
          visibilityCondition: m.visibilityCondition,
        })),
      };

      const res = await fetch(
        `/api/admin/taxonomy/fields/configurations/${encodeURIComponent(selectedTypeId)}`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save field configuration.");

      setNotice(
        `Saved configuration for ${selectedTypeDetail.name} (Schema v${body.schemaVersion}).`
      );
      await loadTypeConfig(selectedTypeId);
      setTypes((prev) =>
        prev.map((t) =>
          t.id === selectedTypeId
            ? {
                ...t,
                schemaVersion: body.schemaVersion,
                _count: { fields: body.fields?.length ?? t._count.fields },
              }
            : t
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save field configuration.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFieldDefinition = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const options = newDefForm.optionsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => {
          const [rawVal, rawLabel] = line.includes("|")
            ? line.split("|")
            : [line.toUpperCase().replace(/[^A-Z0-9]+/g, "_"), line];
          return {
            value: (rawVal ?? "").trim(),
            label: (rawLabel ?? rawVal ?? "").trim(),
            displayOrder: idx,
            enabled: true,
          };
        });

      const res = await fetch("/api/admin/taxonomy/fields/definitions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: newDefForm.key.trim().toLowerCase(),
          label: newDefForm.label.trim(),
          description: newDefForm.description.trim() || null,
          groupKey: newDefForm.groupKey,
          dataType: newDefForm.dataType,
          controlType: newDefForm.controlType,
          unitType: newDefForm.unitType.trim() || null,
          placeholder: newDefForm.placeholder.trim() || null,
          isFilterable: true,
          status: "ACTIVE",
          options,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not create field definition.");

      setDefinitions((prev) => [...prev, body]);
      setAddFieldId(body.id);
      setCreateDefOpen(false);
      setNewDefForm({
        key: "",
        label: "",
        description: "",
        groupKey: "SPECIFICATIONS",
        dataType: "STRING",
        controlType: "TEXT",
        unitType: "",
        placeholder: "",
        optionsText: "",
      });
      setNotice(`Created field definition "${body.label}" (${body.key}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create field definition.");
    } finally {
      setBusy(false);
    }
  };

  // Live preview resolution
  const resolvedPreviewFields = React.useMemo(() => {
    const sourceRecords: PropertyTypeFieldSourceRecord[] = mappings.map((m, idx) => ({
      id: `${m.fieldDefinitionId}-${idx}`,
      fieldDefinitionId: m.fieldDefinitionId,
      applicablePurposeCodes: m.applicablePurposeCodes,
      labelOverride: m.labelOverride || null,
      sectionName: m.sectionName || null,
      isRequired: m.isRequired,
      isVisible: m.isVisible,
      isSearchable: m.isSearchable,
      isFilterable: m.isFilterable,
      displayOrder: idx,
      defaultValue: m.defaultValue,
      allowedOptionValues: m.allowedOptionValues,
      visibilityCondition: m.visibilityCondition,
      schemaVersion: selectedTypeDetail?.schemaVersion ?? 1,
      fieldDefinition: m.fieldDefinition,
    }));

    return resolvePropertyFieldRecords(sourceRecords, {
      purpose: previewPurpose,
      values: previewValues,
    });
  }, [mappings, previewPurpose, previewValues, selectedTypeDetail?.schemaVersion]);

  const runServerPreviewValidation = async () => {
    if (!selectedTypeId) return;
    setBusy(true);
    setPreviewValidationMsg(null);
    try {
      const res = await fetch("/api/admin/taxonomy/fields/validate-preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyTypeId: selectedTypeId,
          purpose: previewPurpose,
          values: previewValues,
        }),
      });
      const body = await res.json();
      if (res.ok) {
        setPreviewValidationMsg({
          ok: true,
          text: "Server validation passed against saved field schema.",
        });
      } else {
        setPreviewValidationMsg({
          ok: false,
          text: body.message ?? "Validation errors detected.",
          fieldErrors: body.fieldErrors ?? {},
        });
      }
    } catch (err) {
      setPreviewValidationMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Preview validation failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const eligibleTypePurposes =
    selectedTypeDetail?.purposes.map((p) => p.purpose) ?? [];

  return (
    <AdminShell
      title="Dynamic Property Field Configurations"
      eyebrow="Property Schema Studio"
      description="Configure subtype-specific attributes, validation bounds, listing purpose scoping, and declarative conditional visibility."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCreateDefOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Field Definition</span>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/properties/categories">Categories &amp; Types</Link>
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={!dirty || busy || !selectedTypeId}
            onClick={() => void saveConfiguration()}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{dirty ? "Save Configuration*" : "Configuration Saved"}</span>
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <AdminPropertySubnav active="catalog" />
        {error ? (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {/* 3-Column Studio Grid */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[290px_minmax(0,1fr)_390px]">
          {/* LEFT: Property Type Selector */}
          <Card className="h-fit">
            <CardHeader className="border-b border-border pb-3.5">
              <CardTitle className="text-sm">1. Select Property Type</CardTitle>
              <div className="mt-2 space-y-2">
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger aria-label="Filter by property category" className="h-9 text-xs">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Categories</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    placeholder="Filter types..."
                    className="h-9 pl-8 text-xs"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="max-h-[65vh] overflow-y-auto p-2">
              {loading ? (
                <p className="p-4 text-xs text-muted-foreground">Loading types…</p>
              ) : filteredTypes.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground">No matching property types.</p>
              ) : (
                <div className="space-y-1">
                  {filteredTypes.map((pt) => {
                    const isSelected = pt.id === selectedTypeId;
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setSelectedTypeId(pt.id);
                          void loadTypeConfig(pt.id);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors",
                          isSelected
                            ? "bg-accent-subtle text-foreground"
                            : "hover:bg-surface-muted"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{pt.name}</p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {pt.category.name} · v{pt.schemaVersion}
                          </p>
                        </div>
                        <Badge variant={isSelected ? "accent" : "outline"} className="ml-2 shrink-0 text-[10px]">
                          {pt._count.fields}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* CENTER: Assigned Fields List */}
          <Card className="min-w-0">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">
                    2. {selectedTypeDetail?.name ?? "Property Type"} Fields
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Schema v{selectedTypeDetail?.schemaVersion ?? 1} · {mappings.length} mapped attributes
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Select value={addFieldId} onValueChange={setAddFieldId}>
                    <SelectTrigger aria-label="Add field definition" className="h-9 w-52 text-xs">
                      <SelectValue placeholder="Add existing field…" />
                    </SelectTrigger>
                    <SelectContent>
                      {unassignedDefinitions.map((def) => (
                        <SelectItem key={def.id} value={def.id}>
                          {def.label} ({def.key})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!addFieldId}
                    onClick={handleAddField}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {mappings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  No fields are assigned to this property type yet. Add supported fields above.
                </div>
              ) : (
                <div className="space-y-2">
                  {mappings.map((item, idx) => {
                    const isActive = idx === selectedFieldIndex;
                    return (
                      <div
                        key={item.fieldDefinitionId}
                        onClick={() => {
                          setSelectedFieldIndex(idx);
                          setRightTab("settings");
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 transition-all sm:flex-row sm:items-center sm:justify-between",
                          isActive
                            ? "border-accent bg-accent-subtle/40 shadow-subtle"
                            : "border-border bg-surface hover:bg-surface-muted/40",
                          !item.isVisible && "opacity-60"
                        )}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-sm text-foreground">
                              {item.labelOverride || item.fieldDefinition.label}
                            </span>
                            <code className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {item.fieldDefinition.key}
                            </code>
                            {item.isRequired ? (
                              <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                                Required
                              </Badge>
                            ) : null}
                            {item.visibilityCondition ? (
                              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                                Conditional
                              </Badge>
                            ) : null}
                            {!item.isVisible ? (
                              <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                                Disabled
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.fieldDefinition.controlType} ·{" "}
                            {item.applicablePurposeCodes.length > 0
                              ? `Purposes: ${item.applicablePurposeCodes.join(", ")}`
                              : "All eligible purposes"}
                          </p>
                        </div>

                        <div
                          className="flex shrink-0 items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={idx === 0}
                            onClick={() => moveField(idx, -1)}
                            aria-label="Move field up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={idx === mappings.length - 1}
                            onClick={() => moveField(idx, 1)}
                            aria-label="Move field down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => removeField(idx)}
                            aria-label="Remove field"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* RIGHT: Field Settings & Live Form Preview */}
          <Card className="h-fit">
            <Tabs
              value={rightTab}
              onValueChange={(v) => setRightTab(v as "settings" | "preview")}
            >
              <CardHeader className="border-b border-border pb-3">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="settings" className="gap-1.5 text-xs">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Field Settings</span>
                  </TabsTrigger>
                  <TabsTrigger value="preview" className="gap-1.5 text-xs">
                    <Eye className="h-3.5 w-3.5" />
                    <span>Live Preview</span>
                  </TabsTrigger>
                </TabsList>
              </CardHeader>

              <TabsContent value="settings" className="m-0">
                <CardContent className="space-y-4 p-4">
                  {!activeMapping ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                      Select an assigned field from the center list to configure its properties.
                    </p>
                  ) : (
                    <>
                      <div className="rounded-lg border border-border bg-surface-muted/40 p-3">
                        <p className="text-sm font-semibold">
                          {activeMapping.fieldDefinition.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {activeMapping.fieldDefinition.key} · {activeMapping.fieldDefinition.dataType}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="field-configurations-console-custom-label-override" className="text-xs font-semibold">Custom Label Override</label>
                        <Input id="field-configurations-console-custom-label-override"
                          value={activeMapping.labelOverride}
                          onChange={(e) =>
                            updateActiveMapping({ labelOverride: e.target.value })
                          }
                          placeholder={activeMapping.fieldDefinition.label}
                          className="h-9 text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="field-configurations-console-section-group-override" className="text-xs font-semibold">Section Group Override</label>
                        <Input id="field-configurations-console-section-group-override"
                          value={activeMapping.sectionName}
                          onChange={(e) =>
                            updateActiveMapping({ sectionName: e.target.value })
                          }
                          placeholder={activeMapping.fieldDefinition.groupKey}
                          className="h-9 text-xs"
                        />
                      </div>

                      <div className="space-y-2 rounded-lg border border-border p-3">
                        <label className="flex items-center gap-2 text-xs font-medium">
                          <Checkbox
                            checked={activeMapping.isRequired}
                            onCheckedChange={(s) =>
                              updateActiveMapping({ isRequired: Boolean(s) })
                            }
                          />
                          <span>Required field for listing submission</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs font-medium">
                          <Checkbox
                            checked={activeMapping.isVisible}
                            onCheckedChange={(s) =>
                              updateActiveMapping({ isVisible: Boolean(s) })
                            }
                          />
                          <span>Enabled / visible in schema</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs font-medium">
                          <Checkbox
                            checked={activeMapping.isFilterable}
                            onCheckedChange={(s) =>
                              updateActiveMapping({ isFilterable: Boolean(s) })
                            }
                          />
                          <span>Eligible for Prompt 6 search filters</span>
                        </label>
                      </div>

                      {/* Purpose Scoping */}
                      <div className="space-y-2 rounded-lg border border-border p-3">
                        <span className="block text-xs font-semibold">
                          Applicable Listing Purposes
                        </span>
                        <p className="text-[11px] text-muted-foreground">
                          Leave all unchecked to apply across every purpose enabled on this type.
                        </p>
                        <div className="flex flex-wrap gap-3 pt-1">
                          {eligibleTypePurposes.map((p) => {
                            const checked = activeMapping.applicablePurposeCodes.includes(p.code);
                            return (
                              <label key={p.code} className="flex items-center gap-1.5 text-xs">
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(state) => {
                                    const next = state
                                      ? Array.from(
                                          new Set([
                                            ...activeMapping.applicablePurposeCodes,
                                            p.code,
                                          ])
                                        )
                                      : activeMapping.applicablePurposeCodes.filter(
                                          (code) => code !== p.code
                                        );
                                    updateActiveMapping({ applicablePurposeCodes: next });
                                  }}
                                />
                                <span>{p.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Allowed Option Subset (for Select / Multi-select) */}
                      {activeMapping.fieldDefinition.options.length > 0 ? (
                        <div className="space-y-2 rounded-lg border border-border p-3">
                          <span className="block text-xs font-semibold">
                            Allowed Options Subset
                          </span>
                          <div className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
                            {activeMapping.fieldDefinition.options.map((opt) => {
                              const checked =
                                activeMapping.allowedOptionValues.length === 0 ||
                                activeMapping.allowedOptionValues.includes(opt.value);
                              return (
                                <label key={opt.id} className="flex items-center gap-2 text-xs">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(state) => {
                                      const allVals = activeMapping.fieldDefinition.options.map(
                                        (o) => o.value
                                      );
                                      const currentSet =
                                        activeMapping.allowedOptionValues.length > 0
                                          ? activeMapping.allowedOptionValues
                                          : allVals;
                                      const next = state
                                        ? Array.from(new Set([...currentSet, opt.value]))
                                        : currentSet.filter((v) => v !== opt.value);
                                      updateActiveMapping({
                                        allowedOptionValues:
                                          next.length === allVals.length ? [] : next,
                                      });
                                    }}
                                  />
                                  <span>{opt.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      {/* Declarative Conditional Visibility Rule */}
                      <div className="space-y-2 rounded-lg border border-border p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">
                            Conditional Visibility
                          </span>
                          {activeMapping.visibilityCondition ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[11px] text-destructive"
                              onClick={() =>
                                updateActiveMapping({ visibilityCondition: null })
                              }
                            >
                              Clear Rule
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => {
                                const otherField = mappings.find(
                                  (m) => m.fieldDefinitionId !== activeMapping.fieldDefinitionId
                                );
                                updateActiveMapping({
                                  visibilityCondition: {
                                    match: "ALL",
                                    rules: [
                                      {
                                        source: otherField ? "field" : "purpose",
                                        key: otherField
                                          ? otherField.fieldDefinition.key
                                          : "listing_purpose",
                                        operator: "eq",
                                        value: "",
                                      },
                                    ],
                                  },
                                });
                              }}
                            >
                              + Add Condition
                            </Button>
                          )}
                        </div>

                        {activeMapping.visibilityCondition ? (
                          <div className="space-y-2 pt-1">
                            {activeMapping.visibilityCondition.rules.map((rule, rIdx) => (
                              <div
                                key={rIdx}
                                className="space-y-2 rounded-md border border-border bg-surface-muted/40 p-2.5 text-xs"
                              >
                                <div className="grid grid-cols-2 gap-2">
                                  <Select
                                    value={rule.source}
                                    onValueChange={(v) => {
                                      const rules = [
                                        ...activeMapping.visibilityCondition!.rules,
                                      ];
                                      rules[rIdx] = {
                                        ...rule,
                                        source: v as "purpose" | "field",
                                        key:
                                          v === "purpose"
                                            ? "listing_purpose"
                                            : mappings.find(
                                                (m) =>
                                                  m.fieldDefinitionId !==
                                                  activeMapping.fieldDefinitionId
                                              )?.fieldDefinition.key ?? "listing_purpose",
                                      };
                                      updateActiveMapping({
                                        visibilityCondition: {
                                          ...activeMapping.visibilityCondition!,
                                          rules,
                                        },
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="field">When Field</SelectItem>
                                      <SelectItem value="purpose">When Purpose</SelectItem>
                                    </SelectContent>
                                  </Select>

                                  {rule.source === "field" ? (
                                    <Select
                                      value={rule.key}
                                      onValueChange={(v) => {
                                        const rules = [
                                          ...activeMapping.visibilityCondition!.rules,
                                        ];
                                        rules[rIdx] = { ...rule, key: v };
                                        updateActiveMapping({
                                          visibilityCondition: {
                                            ...activeMapping.visibilityCondition!,
                                            rules,
                                          },
                                        });
                                      }}
                                    >
                                      <SelectTrigger className="h-8 text-xs">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {mappings
                                          .filter(
                                            (m) =>
                                              m.fieldDefinitionId !==
                                              activeMapping.fieldDefinitionId
                                          )
                                          .map((m) => (
                                            <SelectItem
                                              key={m.fieldDefinition.key}
                                              value={m.fieldDefinition.key}
                                            >
                                              {m.fieldDefinition.label}
                                            </SelectItem>
                                          ))}
                                      </SelectContent>
                                    </Select>
                                  ) : (
                                    <Input
                                      disabled
                                      value="listing_purpose"
                                      className="h-8 font-mono text-xs"
                                    />
                                  )}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <Select
                                    value={rule.operator}
                                    onValueChange={(v) => {
                                      const rules = [
                                        ...activeMapping.visibilityCondition!.rules,
                                      ];
                                      rules[rIdx] = {
                                        ...rule,
                                        operator: v as ConditionOperatorValue,
                                      };
                                      updateActiveMapping({
                                        visibilityCondition: {
                                          ...activeMapping.visibilityCondition!,
                                          rules,
                                        },
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="eq">Equals</SelectItem>
                                      <SelectItem value="neq">Not Equals</SelectItem>
                                      <SelectItem value="in">In List (comma)</SelectItem>
                                      <SelectItem value="exists">Has Any Value</SelectItem>
                                    </SelectContent>
                                  </Select>

                                  {rule.operator !== "exists" ? (
                                    <Input
                                      value={
                                        Array.isArray(rule.value)
                                          ? rule.value.join(",")
                                          : String(rule.value ?? "")
                                      }
                                      onChange={(e) => {
                                        const rules = [
                                          ...activeMapping.visibilityCondition!.rules,
                                        ];
                                        const raw = e.target.value;
                                        rules[rIdx] = {
                                          ...rule,
                                          value:
                                            rule.operator === "in"
                                              ? raw.split(",").map((s) => s.trim()).filter(Boolean)
                                              : raw,
                                        };
                                        updateActiveMapping({
                                          visibilityCondition: {
                                            ...activeMapping.visibilityCondition!,
                                            rules,
                                          },
                                        });
                                      }}
                                      placeholder="Value..."
                                      className="h-8 text-xs"
                                    />
                                  ) : null}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-muted-foreground">
                            Always visible when its listing purpose matches.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </TabsContent>

              <TabsContent value="preview" className="m-0">
                <CardContent className="space-y-4 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Preview Purpose:
                    </span>
                    <div className="flex gap-1">
                      {eligibleTypePurposes.map((p) => (
                        <button
                          key={p.code}
                          type="button"
                          onClick={() => setPreviewPurpose(p.code)}
                          className={cn(
                            "rounded-md border px-2.5 py-1 text-xs font-medium",
                            previewPurpose === p.code
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-surface text-foreground"
                          )}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                    {resolvedPreviewFields
                      .filter((f) => f.currentlyVisible)
                      .map((field) => {
                        const val = previewValues[field.key];
                        return (
                          <div key={field.id} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-semibold text-foreground">
                                {field.label}
                                {field.isRequired ? (
                                  <span className="ml-0.5 text-destructive">*</span>
                                ) : null}
                              </label>
                              {field.unitType ? (
                                <span className="text-[10px] text-muted-foreground">
                                  {field.unitType}
                                </span>
                              ) : null}
                            </div>

                            {field.controlType === "SELECT" ? (
                              <Select
                                value={typeof val === "string" ? val : ""}
                                onValueChange={(v) =>
                                  setPreviewValues((prev) => ({
                                    ...prev,
                                    [field.key]: v,
                                  }))
                                }
                              >
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue placeholder={`Select ${field.label}`} />
                                </SelectTrigger>
                                <SelectContent>
                                  {field.options.map((o) => (
                                    <SelectItem key={o.value} value={o.value}>
                                      {o.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : field.controlType === "MULTI_SELECT" ? (
                              <div className="flex flex-wrap gap-1.5">
                                {field.options.map((o) => {
                                  const selected =
                                    Array.isArray(val) && val.includes(o.value);
                                  return (
                                    <button
                                      key={o.value}
                                      type="button"
                                      onClick={() => {
                                        const cur = Array.isArray(val) ? val : [];
                                        const next = selected
                                          ? cur.filter((x) => x !== o.value)
                                          : [...cur, o.value];
                                        setPreviewValues((prev) => ({
                                          ...prev,
                                          [field.key]: next,
                                        }));
                                      }}
                                      className={cn(
                                        "rounded border px-2 py-1 text-[11px]",
                                        selected
                                          ? "border-accent bg-accent text-accent-foreground"
                                          : "border-border bg-surface text-foreground"
                                      )}
                                    >
                                      {o.label}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : field.controlType === "TOGGLE" ||
                              field.controlType === "BOOLEAN" ? (
                              <label className="flex items-center gap-2 text-xs">
                                <Checkbox
                                  checked={Boolean(val)}
                                  onCheckedChange={(s) =>
                                    setPreviewValues((prev) => ({
                                      ...prev,
                                      [field.key]: Boolean(s),
                                    }))
                                  }
                                />
                                <span>Yes</span>
                              </label>
                            ) : field.controlType === "AREA_MEASUREMENT" ? (
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  placeholder="Area value"
                                  value={
                                    val && typeof val === "object" && "value" in val
                                      ? String((val as { value?: number }).value ?? "")
                                      : ""
                                  }
                                  onChange={(e) =>
                                    setPreviewValues((prev) => ({
                                      ...prev,
                                      [field.key]: {
                                        value: Number(e.target.value),
                                        unit: field.unitType ?? "SQFT",
                                      },
                                    }))
                                  }
                                  className="h-9 text-xs"
                                />
                                <span className="flex h-9 items-center rounded-md border border-border bg-surface-muted px-2.5 text-xs">
                                  {field.unitType ?? "SQFT"}
                                </span>
                              </div>
                            ) : (
                              <Input
                                type={
                                  field.controlType === "NUMBER" ||
                                  field.controlType === "DECIMAL" ||
                                  field.controlType === "CURRENCY"
                                    ? "number"
                                    : field.controlType === "DATE"
                                      ? "date"
                                      : "text"
                                }
                                placeholder={field.placeholder ?? ""}
                                value={
                                  typeof val === "string" || typeof val === "number"
                                    ? String(val)
                                    : ""
                                }
                                onChange={(e) =>
                                  setPreviewValues((prev) => ({
                                    ...prev,
                                    [field.key]:
                                      field.dataType === "NUMBER" ||
                                      field.dataType === "DECIMAL" ||
                                      field.dataType === "CURRENCY"
                                        ? e.target.value === ""
                                          ? ""
                                          : Number(e.target.value)
                                        : e.target.value,
                                  }))
                                }
                                className="h-9 text-xs"
                              />
                            )}
                            {previewValidationMsg?.fieldErrors?.[field.key] ? (
                              <p className="text-[11px] text-destructive">
                                {previewValidationMsg.fieldErrors[field.key]}
                              </p>
                            ) : null}
                          </div>
                        );
                      })}
                  </div>

                  {previewValidationMsg ? (
                    <div
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs",
                        previewValidationMsg.ok
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-destructive/30 bg-destructive/10 text-destructive"
                      )}
                    >
                      {previewValidationMsg.text}
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={busy || dirty}
                    onClick={() => void runServerPreviewValidation()}
                  >
                    {dirty
                      ? "Save Configuration to Test Server Validation"
                      : "Test Server Zod Validation"}
                  </Button>
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>

      {/* Create New Field Definition Modal */}
      <Dialog open={createDefOpen} onOpenChange={setCreateDefOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Supported Field Definition</DialogTitle>
            <DialogDescription>
              Only safe, predefined data types and UI controls are permitted. Arbitrary code or HTML is never executed.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFieldDefinition} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="field-configurations-console-field-label" className="text-xs font-semibold">Field Label</label>
                <Input id="field-configurations-console-field-label"
                  required
                  value={newDefForm.label}
                  onChange={(e) => {
                    const label = e.target.value;
                    setNewDefForm((prev) => ({
                      ...prev,
                      label,
                      key: label
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "_")
                        .replace(/^_+|_+$/g, ""),
                    }));
                  }}
                  placeholder="e.g., Pantry Area"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="field-configurations-console-field-key-snake-case" className="text-xs font-semibold">Field Key (snake_case)</label>
                <Input id="field-configurations-console-field-key-snake-case"
                  required
                  value={newDefForm.key}
                  onChange={(e) =>
                    setNewDefForm((prev) => ({ ...prev, key: e.target.value }))
                  }
                  placeholder="pantry_area"
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Data Type</label>
                <Select
                  value={newDefForm.dataType}
                  onValueChange={(v) => {
                    const dt = v as FieldDataTypeValue;
                    setNewDefForm((prev) => ({
                      ...prev,
                      dataType: dt,
                      controlType: DATA_TYPE_CONTROL_COMPATIBILITY[dt][0]!,
                    }));
                  }}
                >
                  <SelectTrigger aria-label="Data Type" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(DATA_TYPE_CONTROL_COMPATIBILITY) as FieldDataTypeValue[]).map(
                      (dt) => (
                        <SelectItem key={dt} value={dt}>
                          {dt}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Control Type</label>
                <Select
                  value={newDefForm.controlType}
                  onValueChange={(v) =>
                    setNewDefForm((prev) => ({
                      ...prev,
                      controlType: v as FieldControlTypeValue,
                    }))
                  }
                >
                  <SelectTrigger aria-label="Control Type" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DATA_TYPE_CONTROL_COMPATIBILITY[newDefForm.dataType].map(
                      (ct) => (
                        <SelectItem key={ct} value={ct}>
                          {ct}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Group</label>
                <Select
                  value={newDefForm.groupKey}
                  onValueChange={(v) =>
                    setNewDefForm((prev) => ({
                      ...prev,
                      groupKey: v as (typeof ALLOWED_FIELD_GROUPS)[number],
                    }))
                  }
                >
                  <SelectTrigger aria-label="Group" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALLOWED_FIELD_GROUPS.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {newDefForm.dataType === "ENUM" ||
            newDefForm.dataType === "ENUM_ARRAY" ? (
              <div className="space-y-1">
                <label htmlFor="field-configurations-console-options-one-per-line-value-label-or-just-" className="text-xs font-semibold">
                  Options (one per line: VALUE|Label or just Label)
                </label>
                <textarea id="field-configurations-console-options-one-per-line-value-label-or-just-"
                  required
                  rows={4}
                  value={newDefForm.optionsText}
                  onChange={(e) =>
                    setNewDefForm((prev) => ({ ...prev, optionsText: e.target.value }))
                  }
                  placeholder={"DRY_PANTRY|Dry Pantry\nWET_PANTRY|Wet Pantry"}
                  className="w-full rounded-md border border-input bg-surface px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDefOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={busy}>
                Create Field Definition
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
