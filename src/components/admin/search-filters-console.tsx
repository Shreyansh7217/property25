"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleAlert,
  Eye,
  History,
  Layers,
  Loader2,
  Plus,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ResolvedSearchFilterItem } from "@/lib/search/types";
import type {
  AdminSearchPresetDto,
  AdminSearchWorkspaceDto,
} from "@/modules/search/admin-service";
import type { PublicCategoryDto, PublicListingPurposeDto } from "@/modules/taxonomy/service";
import {
  FILTER_PRESENTATION_CONTROLS,
  type FilterPresentationControlValue,
} from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

type AdminSearchTab = "filters" | "presets" | "revisions";

interface SearchFiltersConsoleProps {
  purposes: readonly PublicListingPurposeDto[];
  categories: readonly PublicCategoryDto[];
}

export function SearchFiltersConsole({
  purposes,
  categories,
}: SearchFiltersConsoleProps) {
  const [tab, setTab] = React.useState<AdminSearchTab>("filters");
  const [purposeCode, setPurposeCode] = React.useState<string>("BUY");
  const [categorySlug, setCategorySlug] = React.useState<string>("residential");
  const [propertyTypeSlug, setPropertyTypeSlug] = React.useState<string>("__ALL__");

  const [workspace, setWorkspace] = React.useState<AdminSearchWorkspaceDto | null>(null);
  const [editableFilters, setEditableFilters] = React.useState<ResolvedSearchFilterItem[]>([]);
  const [selectedFilterKey, setSelectedFilterKey] = React.useState<string>("budget");
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [dirty, setDirty] = React.useState(false);

  // Preset creation form state
  const [newPresetSlug, setNewPresetSlug] = React.useState("");
  const [newPresetLabel, setNewPresetLabel] = React.useState("");
  const [newPresetDesc, setNewPresetDesc] = React.useState("");
  const [newPresetPurpose, setNewPresetPurpose] = React.useState<"BUY" | "RENT" | "LEASE">("BUY");
  const [newPresetCategory, setNewPresetCategory] = React.useState("residential");
  const [newPresetType, setNewPresetType] = React.useState("");
  const [newPresetFilterJson, setNewPresetFilterJson] = React.useState(
    '{"purpose":"buy","category":"residential","bhk":[3]}'
  );

  const selectedCategoryObj =
    categories.find((c) => c.slug === categorySlug) ?? categories[0];

  const loadWorkspace = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (purposeCode) params.set("purpose", purposeCode);
      if (categorySlug) params.set("category", categorySlug);
      if (propertyTypeSlug !== "__ALL__") params.set("type", propertyTypeSlug);

      const res = await fetch(`/api/admin/search/filters?${params.toString()}`, {
        cache: "no-store",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not load search filter studio.");

      const data = body as AdminSearchWorkspaceDto;
      setWorkspace(data);
      setEditableFilters(data.filterSchema.filters);
      if (
        !data.filterSchema.filters.some((f) => f.filterKey === selectedFilterKey) &&
        data.filterSchema.filters[0]
      ) {
        setSelectedFilterKey(data.filterSchema.filters[0].filterKey);
      }
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load search filter configuration.");
    } finally {
      setLoading(false);
    }
  }, [purposeCode, categorySlug, propertyTypeSlug, selectedFilterKey]);

  React.useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const selectedFilter =
    editableFilters.find((f) => f.filterKey === selectedFilterKey) ??
    editableFilters[0] ??
    null;

  const updateFilterItem = (
    filterKey: string,
    patch: Partial<ResolvedSearchFilterItem>
  ) => {
    setEditableFilters((prev) =>
      prev.map((item) => (item.filterKey === filterKey ? { ...item, ...patch } : item))
    );
    setDirty(true);
  };

  const moveFilter = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= editableFilters.length) return;
    const copy = [...editableFilters];
    const [removed] = copy.splice(index, 1);
    if (!removed) return;
    copy.splice(target, 0, removed);
    const reordered = copy.map((item, idx) => ({ ...item, displayOrder: (idx + 1) * 10 }));
    setEditableFilters(reordered);
    setDirty(true);
  };

  const handleSaveDraft = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        purposeCode: purposeCode as "BUY" | "RENT" | "LEASE",
        categorySlug,
        propertyTypeSlug: propertyTypeSlug === "__ALL__" ? null : propertyTypeSlug,
        items: editableFilters.map((f, idx) => ({
          filterKey: f.filterKey,
          fieldDefinitionId: f.fieldDefinitionId,
          groupKey: f.groupKey,
          displayLabel: f.displayLabel,
          helpText: f.helpText,
          controlType: f.controlType,
          displayOrder: f.displayOrder || (idx + 1) * 10,
          isEnabled: f.isEnabled,
          isVisibleInBasic: f.isVisibleInBasic,
          isDefaultExpanded: f.isDefaultExpanded,
          defaultValueJson: f.defaultValue ?? null,
          quickSelectRangesJson:
            f.quickSelectRanges.length > 0 ? f.quickSelectRanges : null,
          allowedOptionValues: [],
        })),
      };

      const res = await fetch("/api/admin/search/filters", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save draft filter configuration.");
      setNotice(
        `Draft saved for scope "${body.scopeKey}" (${body.filterCount} filters). Click Publish Live to deploy.`
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save draft.");
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (dirty) {
        await handleSaveDraft();
      }
      const res = await fetch("/api/admin/search/filters/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          purposeCode: purposeCode as "BUY" | "RENT" | "LEASE",
          categorySlug,
          propertyTypeSlug: propertyTypeSlug === "__ALL__" ? null : propertyTypeSlug,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not publish filter configuration.");
      setNotice(
        `Published filter configuration live for "${body.scopeKey}" (${body.publishedCount} filters). Public search is updated.`
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish configuration.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const parsedFilterJson = JSON.parse(newPresetFilterJson);
      const res = await fetch("/api/admin/search/presets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: newPresetSlug.trim().toLowerCase(),
          label: newPresetLabel.trim(),
          description: newPresetDesc.trim() || null,
          purposeCode: newPresetPurpose,
          categorySlug: newPresetCategory || null,
          propertyTypeSlug: newPresetType.trim() || null,
          filterParamsJson: parsedFilterJson,
          displayOrder: ((workspace?.presets.length ?? 0) + 1) * 10,
          isEnabled: true,
          isPublished: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not create search preset.");
      setNewPresetSlug("");
      setNewPresetLabel("");
      setNewPresetDesc("");
      setNotice(`Created preset "${body.label}".`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid preset payload or slug.");
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePreset = async (
    preset: AdminSearchPresetDto,
    field: "isEnabled" | "isPublished"
  ) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/search/presets/${preset.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ [field]: !preset[field] }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not update preset.");
      setNotice(`Updated preset "${preset.label}".`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update preset.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePreset = async (preset: AdminSearchPresetDto) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/search/presets/${preset.id}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not delete preset.");
      setNotice(`Deleted preset "${preset.label}".`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete preset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Search Filters & Presets"
      eyebrow="Search & Discovery Studio"
      description="Configure category- and subtype-specific search filters, ordering, quick-select INR brackets, Basic vs Advanced visibility, and quick search presets with Draft-to-Publish control."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {workspace?.hasUnpublishedDrafts || dirty ? (
            <Badge variant="warning" className="gap-1">
              <CircleAlert className="h-3.5 w-3.5" />
              <span>Unpublished Draft Changes</span>
            </Badge>
          ) : (
            <Badge variant="success">Published & In Sync</Badge>
          )}
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void handleSaveDraft()}>
            <Save className="h-4 w-4" />
            <span>Save Draft</span>
          </Button>
          <Button type="button" variant="accent" size="sm" disabled={busy} onClick={() => void handlePublish()}>
            <Send className="h-4 w-4" />
            <span>Publish Live</span>
          </Button>
        </div>
      }
    >
      {/* Top Studio Mode Switcher */}
      <nav className="mb-6 flex gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-subtle">
        <button
          type="button"
          onClick={() => setTab("filters")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm",
            tab === "filters"
              ? "bg-primary text-primary-foreground shadow-subtle"
              : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filter Configurator</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("presets")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm",
            tab === "presets"
              ? "bg-primary text-primary-foreground shadow-subtle"
              : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          )}
        >
          <Sparkles className="h-4 w-4" />
          <span>Quick Presets ({workspace?.presets.length ?? 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("revisions")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm",
            tab === "revisions"
              ? "bg-primary text-primary-foreground shadow-subtle"
              : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          )}
        >
          <History className="h-4 w-4" />
          <span>Revision History</span>
        </button>
      </nav>

      {error ? (
        <div role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {tab === "filters" ? (
        <div className="grid gap-5 xl:grid-cols-[270px_minmax(0,1fr)_360px]">
          {/* Panel 1: Taxonomy Scope Selector */}
          <Card className="h-fit shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="h-4 w-4 text-accent" />
                <span>Filter Scope</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Listing Purpose</label>
                <Select value={purposeCode} onValueChange={setPurposeCode}>
                  <SelectTrigger aria-label="Listing Purpose">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {purposes.map((p) => (
                      <SelectItem key={p.code} value={p.code}>
                        {p.name} ({p.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Property Category</label>
                <Select
                  value={categorySlug}
                  onValueChange={(v) => {
                    setCategorySlug(v);
                    setPropertyTypeSlug("__ALL__");
                  }}
                >
                  <SelectTrigger aria-label="Property Category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Property Subtype (Optional)</label>
                <Select value={propertyTypeSlug} onValueChange={setPropertyTypeSlug}>
                  <SelectTrigger aria-label="Property Subtype (Optional)">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">Category Default (*)</SelectItem>
                    {(selectedCategoryObj?.propertyTypes ?? []).map((pt) => (
                      <SelectItem key={pt.slug} value={pt.slug}>
                        {pt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
                <p className="font-semibold text-foreground">Active Scope Key</p>
                <code className="mt-1 block font-mono text-[11px] text-accent">
                  {workspace?.scopeKey ?? `${purposeCode}:${categorySlug}:*`}
                </code>
                <p className="mt-1.5 text-muted-foreground">
                  Published Config v{workspace?.filterSchema.configVersion ?? 1}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Panel 2: Filter Group Order & Visibility Controls */}
          <Card className="shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Search className="h-4 w-4 text-accent" />
                  <span>Filter Groups & Order ({editableFilters.length})</span>
                </CardTitle>
                {loading ? <Loader2 className="h-4 w-4 animate-spin text-accent" /> : null}
              </div>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {editableFilters.map((filter, idx) => {
                const isSelected = filter.filterKey === selectedFilter?.filterKey;
                return (
                  <div
                    key={filter.filterKey}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition",
                      isSelected ? "bg-accent-subtle/50" : "hover:bg-surface-muted/40"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedFilterKey(filter.filterKey)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {filter.displayLabel}
                        </span>
                        <code className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {filter.filterKey}
                        </code>
                        {filter.hasUnpublishedDraft ? (
                          <Badge variant="warning" className="text-[10px]">
                            Draft
                          </Badge>
                        ) : null}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                        <span>{filter.groupKey}</span>
                        <span>·</span>
                        <span>{filter.isVisibleInBasic ? "Basic Sidebar" : "Advanced"}</span>
                        {!filter.isEnabled ? (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-destructive">Disabled</span>
                          </>
                        ) : null}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <label className="mr-1 flex items-center gap-1.5 text-xs">
                        <Checkbox
                          checked={filter.isEnabled}
                          onCheckedChange={(s) =>
                            updateFilterItem(filter.filterKey, { isEnabled: Boolean(s) })
                          }
                        />
                        <span>Enabled</span>
                      </label>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={idx === 0}
                        aria-label={`Move ${filter.displayLabel} up`}
                        onClick={() => moveFilter(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={idx === editableFilters.length - 1}
                        aria-label={`Move ${filter.displayLabel} down`}
                        onClick={() => moveFilter(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Panel 3: Filter Settings Editor + Quick-Select Ranges + Live Preview */}
          <Card className="h-fit shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-base">Filter Properties & Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {selectedFilter ? (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="search-filters-console-public-display-label" className="text-xs font-semibold">Public Display Label</label>
                    <Input id="search-filters-console-public-display-label"
                      value={selectedFilter.displayLabel}
                      onChange={(e) =>
                        updateFilterItem(selectedFilter.filterKey, {
                          displayLabel: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="search-filters-console-help-tooltip-description" className="text-xs font-semibold">Help Tooltip / Description</label>
                    <Input id="search-filters-console-help-tooltip-description"
                      value={selectedFilter.helpText ?? ""}
                      placeholder="Optional user guidance text"
                      onChange={(e) =>
                        updateFilterItem(selectedFilter.filterKey, {
                          helpText: e.target.value || null,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Presentation Control Type</label>
                    <Select
                      value={selectedFilter.controlType}
                      onValueChange={(v) =>
                        updateFilterItem(selectedFilter.filterKey, {
                          controlType: v as FilterPresentationControlValue,
                        })
                      }
                    >
                      <SelectTrigger aria-label="Presentation Control Type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FILTER_PRESENTATION_CONTROLS.map((ctrl) => (
                          <SelectItem key={ctrl} value={ctrl}>
                            {ctrl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/30 p-3.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                      <Checkbox
                        checked={selectedFilter.isEnabled}
                        onCheckedChange={(s) =>
                          updateFilterItem(selectedFilter.filterKey, { isEnabled: Boolean(s) })
                        }
                      />
                      <span>Enabled on Public Search</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                      <Checkbox
                        checked={selectedFilter.isVisibleInBasic}
                        onCheckedChange={(s) =>
                          updateFilterItem(selectedFilter.filterKey, {
                            isVisibleInBasic: Boolean(s),
                          })
                        }
                      />
                      <span>Visible in Basic Filter Sidebar (vs Advanced Drawer)</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                      <Checkbox
                        checked={selectedFilter.isDefaultExpanded}
                        onCheckedChange={(s) =>
                          updateFilterItem(selectedFilter.filterKey, {
                            isDefaultExpanded: Boolean(s),
                          })
                        }
                      />
                      <span>Expanded by Default on Page Load</span>
                    </label>
                  </div>

                  {(selectedFilter.filterKey === "budget" ||
                    selectedFilter.filterKey === "area") && (
                    <div className="space-y-2 rounded-xl border border-border p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">
                          Quick-Select Brackets ({selectedFilter.quickSelectRanges.length})
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            updateFilterItem(selectedFilter.filterKey, {
                              quickSelectRanges: [
                                ...selectedFilter.quickSelectRanges,
                                { label: "Custom Bracket", min: 0, max: 10_000_000 },
                              ],
                            })
                          }
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Bracket</span>
                        </Button>
                      </div>
                      {selectedFilter.quickSelectRanges.map((range, rIdx) => (
                        <div key={rIdx} className="grid grid-cols-[1fr_76px_76px_28px] gap-1.5">
                          <Input
                            value={range.label}
                            placeholder="Label"
                            className="h-8 text-xs"
                            onChange={(e) => {
                              const next = [...selectedFilter.quickSelectRanges];
                              next[rIdx] = { ...range, label: e.target.value };
                              updateFilterItem(selectedFilter.filterKey, {
                                quickSelectRanges: next,
                              });
                            }}
                          />
                          <Input
                            type="number"
                            value={range.min ?? ""}
                            placeholder="Min"
                            className="h-8 text-xs"
                            onChange={(e) => {
                              const next = [...selectedFilter.quickSelectRanges];
                              next[rIdx] = {
                                ...range,
                                min: e.target.value ? Number(e.target.value) : undefined,
                              };
                              updateFilterItem(selectedFilter.filterKey, {
                                quickSelectRanges: next,
                              });
                            }}
                          />
                          <Input
                            type="number"
                            value={range.max ?? ""}
                            placeholder="Max"
                            className="h-8 text-xs"
                            onChange={(e) => {
                              const next = [...selectedFilter.quickSelectRanges];
                              next[rIdx] = {
                                ...range,
                                max: e.target.value ? Number(e.target.value) : undefined,
                              };
                              updateFilterItem(selectedFilter.filterKey, {
                                quickSelectRanges: next,
                              });
                            }}
                          />
                          <Button
                            aria-label="Remove"
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-7 text-destructive"
                            onClick={() =>
                              updateFilterItem(selectedFilter.filterKey, {
                                quickSelectRanges: selectedFilter.quickSelectRanges.filter(
                                  (_, i) => i !== rIdx
                                ),
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Mini Live Preview Box */}
                  <div className="space-y-2 rounded-xl border border-dashed border-border bg-surface-muted/30 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <Eye className="h-3.5 w-3.5 text-accent" />
                      <span>Public Card Preview</span>
                    </div>
                    <p className="text-sm font-semibold text-foreground">
                      {selectedFilter.displayLabel}
                    </p>
                    {selectedFilter.helpText ? (
                      <p className="text-xs text-muted-foreground">{selectedFilter.helpText}</p>
                    ) : null}
                    {selectedFilter.options.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {selectedFilter.options.slice(0, 5).map((opt) => (
                          <Badge key={opt.value} variant="outline" className="text-[10px]">
                            {opt.label}
                          </Badge>
                        ))}
                      </div>
                    ) : selectedFilter.quickSelectRanges.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {selectedFilter.quickSelectRanges.map((r) => (
                          <Badge key={r.label} variant="outline" className="text-[10px]">
                            {r.label}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Select a filter group from the list to inspect and configure its settings.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : tab === "presets" ? (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-base">Configured Quick Search Presets</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {(workspace?.presets ?? []).map((preset) => (
                <div key={preset.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{preset.label}</p>
                      <Badge variant="outline" className="text-[10px]">
                        {preset.purposeCode}
                      </Badge>
                      <Badge variant={preset.isPublished ? "success" : "secondary"} className="text-[10px]">
                        {preset.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {preset.description || preset.href}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      disabled={busy}
                      onClick={() => void handleTogglePreset(preset, "isPublished")}
                    >
                      {preset.isPublished ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      disabled={busy}
                      onClick={() => void handleTogglePreset(preset, "isEnabled")}
                    >
                      {preset.isEnabled ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive"
                      disabled={busy}
                      aria-label={`Delete preset ${preset.label}`}
                      onClick={() => void handleDeletePreset(preset)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="h-fit shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-base">Create Quick Search Preset</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleCreatePreset} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="search-filters-console-slug" className="text-xs font-semibold">Slug</label>
                  <Input id="search-filters-console-slug"
                    value={newPresetSlug}
                    onChange={(e) => setNewPresetSlug(e.target.value)}
                    placeholder="luxury-villas-bengaluru"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="search-filters-console-button-label" className="text-xs font-semibold">Button Label</label>
                  <Input id="search-filters-console-button-label"
                    value={newPresetLabel}
                    onChange={(e) => setNewPresetLabel(e.target.value)}
                    placeholder="Bengaluru Villas"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="search-filters-console-description" className="text-xs font-semibold">Description</label>
                  <Input id="search-filters-console-description"
                    value={newPresetDesc}
                    onChange={(e) => setNewPresetDesc(e.target.value)}
                    placeholder="Ready luxury villas across Whitefield & Sarjapur"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Purpose</label>
                    <Select
                      value={newPresetPurpose}
                      onValueChange={(v) => setNewPresetPurpose(v as "BUY" | "RENT" | "LEASE")}
                    >
                      <SelectTrigger aria-label="Purpose">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BUY">BUY</SelectItem>
                        <SelectItem value="RENT">RENT</SelectItem>
                        <SelectItem value="LEASE">LEASE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Category</label>
                    <Select value={newPresetCategory} onValueChange={setNewPresetCategory}>
                      <SelectTrigger aria-label="Category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.slug} value={c.slug}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label htmlFor="search-filters-console-subtype-slug-optional" className="text-xs font-semibold">Subtype Slug (Optional)</label>
                  <Input id="search-filters-console-subtype-slug-optional"
                    value={newPresetType}
                    onChange={(e) => setNewPresetType(e.target.value)}
                    placeholder="villa"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="search-filters-console-filter-params-json" className="text-xs font-semibold">Filter Params JSON</label>
                  <textarea id="search-filters-console-filter-params-json"
                    rows={3}
                    value={newPresetFilterJson}
                    onChange={(e) => setNewPresetFilterJson(e.target.value)}
                    className="w-full rounded-md border border-input bg-surface px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={busy}>
                  <Plus className="h-4 w-4" />
                  <span>Create & Publish Preset</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-base">
              Search Configuration Revision History ({workspace?.revisions.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {(workspace?.revisions.length ?? 0) === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No revisions saved yet for scope &ldquo;{workspace?.scopeKey}&rdquo;. Click Save Draft or Publish Live to record versioned revisions.
              </p>
            ) : (
              workspace?.revisions.map((rev) => (
                <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <Badge variant={rev.event === "PUBLISHED" ? "success" : "warning"}>
                      v{rev.revisionNumber} · {rev.event}
                    </Badge>
                    <code className="text-xs text-muted-foreground">{rev.scopeKey}</code>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {rev.actorName ?? rev.actorEmail ?? "System"} ·{" "}
                    {new Date(rev.createdAt).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </AdminShell>
  );
}
