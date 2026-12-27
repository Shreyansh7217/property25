"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  History,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  LocationAliasTargetTypeValue,
  LocationLevelValue,
  SettlementTypeValue,
  StateTypeValue,
  SubLocalityTypeValue,
} from "@/validations/locations";
import { cn } from "@/lib/utils/cn";

const LEVEL_TABS: Array<{ value: LocationLevelValue; label: string }> = [
  { value: "STATE", label: "States / UTs" },
  { value: "DISTRICT", label: "Districts" },
  { value: "CITY", label: "Cities & Towns" },
  { value: "LOCALITY", label: "Localities" },
  { value: "SUB_LOCALITY", label: "Sub-localities / Sectors" },
  { value: "SEARCH_REGION", label: "Search Regions" },
  { value: "COUNTRY", label: "Countries" },
  { value: "ALIAS", label: "Search Aliases" },
];

interface ImportCoverageSummary {
  coverage: {
    states: number;
    unionTerritories: number;
    districts: number;
    citiesAndTowns: number;
    localities: number;
    aliases: number;
    sourceName: string;
    sourceVersion: string;
    sourceUrl: string;
  };
  runs: Array<{
    id: string;
    datasetName: string;
    sourceVersion: string;
    mode: string;
    status: string;
    statesCount: number;
    unionTerritoriesCount: number;
    districtsCount: number;
    citiesCount: number;
    insertedCount: number;
    updatedCount: number;
    preservedCount: number;
    mergedDuplicatesCount: number;
    startedAt: string | null;
    completedAt: string | null;
  }>;
}

function toSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface GenericLocationRow {
  id: string;
  name?: string;
  code?: string;
  slug?: string;
  alias?: string;
  normalizedAlias?: string;
  targetType?: LocationAliasTargetTypeValue;
  targetId?: string;
  isActive: boolean;
  isPopular?: boolean;
  displayOrder?: number;
  type?: string;
  lgdCode?: string | null;
  settlementType?: SettlementTypeValue | null;
  settlementTypeLabel?: string | null;
  pincodes?: string[];
  districtId?: string | null;
  districtName?: string | null;
  administrativeDistrict?: string | null;
  district?: string | null;
  pincode?: string | null;
  sourceName?: string | null;
  sourceVersion?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  description?: string | null;
  phoneCode?: string | null;
  currencyCode?: string | null;
  countryId?: string;
  stateId?: string;
  cityId?: string;
  localityId?: string;
  country?: { id: string; name: string; code?: string } | null;
  state?: { id: string; name: string; code?: string; country?: { id: string; name: string; code?: string } } | null;
  city?: { id: string; name: string; slug?: string; state?: { id: string; name: string } } | null;
  locality?: { id: string; name: string; city?: { id: string; name: string; state?: { name: string } } } | null;
  searchRegion?: { id: string; name: string; slug: string } | null;
  aliases?: Array<{ id: string; alias: string; isActive: boolean }>;
  cities?: Array<{ city: { id: string; name: string; slug: string; state?: { name: string } } }>;
  _count?: Record<string, number>;
}

export type AdminLocationsRowDto = GenericLocationRow;
export type AdminLocationsImportAuditDto = ImportCoverageSummary;

export function LocationsConsole({
  initialRows,
  initialTotal,
  initialImportAudit,
  initialLevel = "CITY",
  skipShell = false,
}: {
  initialRows?: GenericLocationRow[];
  initialTotal?: number;
  initialImportAudit?: ImportCoverageSummary | null;
  initialLevel?: LocationLevelValue;
  skipShell?: boolean;
} = {}) {
  const [level, setLevel] = React.useState<LocationLevelValue>(initialLevel);
  const [parentFilter, setParentFilter] = React.useState<{
    id: string;
    label: string;
    level: LocationLevelValue;
  } | null>(null);

  const [rows, setRows] = React.useState<GenericLocationRow[]>(initialRows ?? []);
  const [total, setTotal] = React.useState(initialTotal ?? initialRows?.length ?? 0);
  const [page, setPage] = React.useState(1);
  const pageSize = 25;

  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [stateTypeFilter, setStateTypeFilter] = React.useState<"ALL" | "STATE" | "UNION_TERRITORY">("ALL");
  const [stateIdFilter, setStateIdFilter] = React.useState<string>("ALL");
  const [importAudit, setImportAudit] = React.useState<ImportCoverageSummary | null>(
    initialImportAudit ?? null
  );
  const [showImportHistory, setShowImportHistory] = React.useState(false);

  // Parent option pools for drawers
  const [countries, setCountries] = React.useState<GenericLocationRow[]>([]);
  const [states, setStates] = React.useState<GenericLocationRow[]>([]);
  const [cities, setCities] = React.useState<GenericLocationRow[]>([]);
  const [localities, setLocalities] = React.useState<GenericLocationRow[]>([]);
  const [regions, setRegions] = React.useState<GenericLocationRow[]>([]);

  const [loading, setLoading] = React.useState(!initialRows);
  const skipFirstRowsFetchRef = React.useRef(Boolean(initialRows));
  const skipPoolsFetchRef = React.useRef(Boolean(initialRows));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  // Drawer state
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingRow, setEditingRow] = React.useState<GenericLocationRow | null>(null);
  const [formState, setFormState] = React.useState<{
    name: string;
    code: string;
    slug: string;
    parentId: string;
    stateType: StateTypeValue;
    subLocalityType: SubLocalityTypeValue;
    district: string;
    pincode: string;
    latitude: string;
    longitude: string;
    description: string;
    phoneCode: string;
    isPopular: boolean;
    isActive: boolean;
    displayOrder: number;
    cityIds: string[];
    aliasTargetType: LocationAliasTargetTypeValue;
    aliasTargetId: string;
    aliasText: string;
  }>({
    name: "",
    code: "",
    slug: "",
    parentId: "",
    stateType: "STATE",
    subLocalityType: "SECTOR",
    district: "",
    pincode: "",
    latitude: "",
    longitude: "",
    description: "",
    phoneCode: "+91",
    isPopular: false,
    isActive: true,
    displayOrder: 0,
    cityIds: [],
    aliasTargetType: "CITY",
    aliasTargetId: "",
    aliasText: "",
  });

  const [confirmTarget, setConfirmTarget] = React.useState<{
    id: string;
    label: string;
    mode: "DEACTIVATE" | "DELETE";
  } | null>(null);

  const loadRows = React.useCallback(
    async (requestedPage = 1) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          level,
          page: String(requestedPage),
          pageSize: String(pageSize),
          status: statusFilter,
        });
        if (query.trim()) params.set("q", query.trim());
        if (parentFilter && parentFilter.level === level) {
          if (level === "CITY" && parentFilter.id.startsWith("dist:")) {
            params.set("districtId", parentFilter.id.slice(5));
          } else {
            params.set("parentId", parentFilter.id);
          }
        }
        if (level === "STATE" && stateTypeFilter !== "ALL") {
          params.set("stateType", stateTypeFilter);
        }
        if ((level === "DISTRICT" || level === "CITY") && stateIdFilter !== "ALL") {
          params.set("stateId", stateIdFilter);
        }

        const res = await fetch(`/api/admin/locations?${params.toString()}`, {
          cache: "no-store",
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load locations.");
        setRows(body.items ?? []);
        setTotal(body.total ?? 0);
        setPage(body.page ?? requestedPage);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load locations.");
      } finally {
        setLoading(false);
      }
    },
    [level, parentFilter, query, statusFilter, stateTypeFilter, stateIdFilter]
  );

  const loadReferencePools = React.useCallback(async () => {
    try {
      const [cRes, sRes, ciRes, lRes, rRes, impRes] = await Promise.all([
        fetch("/api/admin/locations?level=COUNTRY&pageSize=50", { cache: "no-store" }),
        fetch("/api/admin/locations?level=STATE&pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/locations?level=CITY&pageSize=50&popularOnly=true", { cache: "no-store" }),
        fetch("/api/admin/locations?level=LOCALITY&pageSize=100", { cache: "no-store" }),
        fetch("/api/admin/locations?level=SEARCH_REGION&pageSize=50", { cache: "no-store" }),
        fetch("/api/admin/locations/imports", { cache: "no-store" }),
      ]);
      const [cB, sB, ciB, lB, rB] = await Promise.all([
        cRes.json(),
        sRes.json(),
        ciRes.json(),
        lRes.json(),
        rRes.json(),
      ]);
      setCountries(cB.items ?? []);
      setStates(sB.items ?? []);
      setCities(ciB.items ?? []);
      setLocalities(lB.items ?? []);
      setRegions(rB.items ?? []);
      if (impRes.ok) {
        setImportAudit((await impRes.json()) as ImportCoverageSummary);
      }
    } catch {
      // Non-fatal reference pool fetch
    }
  }, []);

  React.useEffect(() => {
    if (skipFirstRowsFetchRef.current) {
      skipFirstRowsFetchRef.current = false;
      return;
    }
    void loadRows(1);
  }, [loadRows]);

  React.useEffect(() => {
    if (skipPoolsFetchRef.current) {
      skipPoolsFetchRef.current = false;
      return;
    }
    void loadReferencePools();
  }, [loadReferencePools]);

  const openCreateDrawer = () => {
    setEditingRow(null);
    const defaultParent =
      level === "STATE" || level === "SEARCH_REGION"
        ? countries[0]?.id ?? ""
        : level === "DISTRICT"
          ? (parentFilter?.level === "DISTRICT" ? parentFilter.id : stateIdFilter !== "ALL" ? stateIdFilter : states[0]?.id ?? "")
          : level === "CITY"
            ? (parentFilter?.level === "CITY" && !parentFilter.id.startsWith("dist:") ? parentFilter.id : stateIdFilter !== "ALL" ? stateIdFilter : states[0]?.id ?? "")
            : level === "LOCALITY"
              ? (parentFilter?.level === "LOCALITY" ? parentFilter.id : cities[0]?.id ?? "")
              : level === "SUB_LOCALITY"
                ? (parentFilter?.level === "SUB_LOCALITY" ? parentFilter.id : localities[0]?.id ?? "")
                : "";

    setFormState({
      name: "",
      code: "",
      slug: "",
      parentId: defaultParent,
      stateType: "STATE",
      subLocalityType: "SECTOR",
      district: "",
      pincode: "",
      latitude: "",
      longitude: "",
      description: "",
      phoneCode: "+91",
      isPopular: false,
      isActive: true,
      displayOrder: rows.length + 1,
      cityIds: [],
      aliasTargetType: "CITY",
      aliasTargetId: cities[0]?.id ?? "",
      aliasText: "",
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (row: GenericLocationRow) => {
    setEditingRow(row);
    setFormState({
      name: row.name ?? "",
      code: row.code ?? "",
      slug: row.slug ?? "",
      parentId:
        row.countryId ?? row.stateId ?? row.cityId ?? row.localityId ?? "",
      stateType: (row.type as StateTypeValue) ?? "STATE",
      subLocalityType: (row.type as SubLocalityTypeValue) ?? "SECTOR",
      district: row.administrativeDistrict ?? row.district ?? "",
      pincode: row.pincode ?? "",
      latitude: row.latitude !== null && row.latitude !== undefined ? String(row.latitude) : "",
      longitude: row.longitude !== null && row.longitude !== undefined ? String(row.longitude) : "",
      description: row.description ?? "",
      phoneCode: row.phoneCode ?? "+91",
      isPopular: Boolean(row.isPopular),
      isActive: row.isActive,
      displayOrder: row.displayOrder ?? 0,
      cityIds: row.cities?.map((c) => c.city.id) ?? [],
      aliasTargetType: row.targetType ?? "CITY",
      aliasTargetId: row.targetId ?? "",
      aliasText: row.alias ?? "",
    });
    setDrawerOpen(true);
  };

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const latNum = formState.latitude.trim() ? Number(formState.latitude.trim()) : null;
    const lngNum = formState.longitude.trim() ? Number(formState.longitude.trim()) : null;

    let dataPayload: Record<string, unknown> = {};
    if (level === "COUNTRY") {
      dataPayload = {
        code: formState.code.toUpperCase(),
        name: formState.name,
        slug: formState.slug,
        phoneCode: formState.phoneCode || null,
        currencyCode: "INR",
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "STATE") {
      dataPayload = {
        countryId: formState.parentId,
        code: formState.code.toUpperCase(),
        name: formState.name,
        slug: formState.slug,
        type: formState.stateType,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "DISTRICT") {
      dataPayload = {
        stateId: formState.parentId,
        name: formState.name,
        slug: formState.slug,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "CITY") {
      dataPayload = {
        stateId: formState.parentId,
        name: formState.name,
        slug: formState.slug,
        administrativeDistrict: formState.district || null,
        latitude: latNum,
        longitude: lngNum,
        isPopular: formState.isPopular,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "LOCALITY") {
      dataPayload = {
        cityId: formState.parentId,
        name: formState.name,
        slug: formState.slug,
        district: formState.district || null,
        pincode: formState.pincode.trim() || null,
        latitude: latNum,
        longitude: lngNum,
        isPopular: formState.isPopular,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "SUB_LOCALITY") {
      dataPayload = {
        localityId: formState.parentId,
        name: formState.name,
        slug: formState.slug,
        type: formState.subLocalityType,
        pincode: formState.pincode.trim() || null,
        latitude: latNum,
        longitude: lngNum,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
      };
    } else if (level === "SEARCH_REGION") {
      dataPayload = {
        countryId: formState.parentId,
        code: formState.code.toUpperCase(),
        name: formState.name,
        slug: formState.slug,
        description: formState.description || null,
        isPopular: formState.isPopular,
        isActive: formState.isActive,
        displayOrder: Number(formState.displayOrder) || 0,
        cityIds: formState.cityIds,
      };
    } else if (level === "ALIAS") {
      dataPayload = editingRow
        ? { alias: formState.aliasText, isActive: formState.isActive }
        : {
            targetType: formState.aliasTargetType,
            targetId: formState.aliasTargetId,
            alias: formState.aliasText,
            isActive: formState.isActive,
          };
    }

    try {
      const url = editingRow
        ? `/api/admin/locations/${level.toLowerCase()}/${editingRow.id}`
        : "/api/admin/locations";
      const res = await fetch(url, {
        method: editingRow ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          editingRow ? dataPayload : { level, data: dataPayload }
        ),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save location record.");

      setDrawerOpen(false);
      setNotice(
        editingRow
          ? `Updated ${level.toLowerCase()} record.`
          : `Created new ${level.toLowerCase()} record.`
      );
      await Promise.all([loadRows(page), loadReferencePools()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save location.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (row: GenericLocationRow) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/locations/${level.toLowerCase()}/${row.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ isActive: !row.isActive }),
        }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Update failed.");
      setNotice(`Location status updated.`);
      await loadRows(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const executeConfirm = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/locations/${level.toLowerCase()}/${confirmTarget.id}?mode=${confirmTarget.mode.toLowerCase()}`,
        { method: "DELETE" }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Operation failed.");
      setNotice(
        confirmTarget.mode === "DELETE"
          ? `Deleted "${confirmTarget.label}".`
          : `Deactivated "${confirmTarget.label}".`
      );
      setConfirmTarget(null);
      await Promise.all([loadRows(page), loadReferencePools()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const locationWorkspaceBody = (
    <>
      <div data-testid="admin-locations-console" className="space-y-5">
        <AdminPropertySubnav active="locations" />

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

        {/* Pan-India Authoritative Dataset Coverage KPIs & Import Audit Bar */}
        {importAudit ? (
          <div className="space-y-3.5">
            <section
              aria-label="Pan-India location hierarchy coverage"
              className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-5"
            >
              <AdminMetricCard
                label="States & UTs"
                value={`${importAudit.coverage.states} + ${importAudit.coverage.unionTerritories}`}
                supportingText={`Official LGD ${importAudit.coverage.sourceVersion}`}
                icon={<Compass className="h-4 w-4" aria-hidden="true" />}
                tone="brand"
              />
              <AdminMetricCard
                label="Districts"
                value={importAudit.coverage.districts.toLocaleString("en-IN")}
                supportingText="Administrative districts"
                icon={<Database className="h-4 w-4" aria-hidden="true" />}
                tone="slate"
              />
              <AdminMetricCard
                label="Cities & Towns"
                value={importAudit.coverage.citiesAndTowns.toLocaleString("en-IN")}
                supportingText="Canonical city directory"
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                tone="success"
              />
              <AdminMetricCard
                label="Localities"
                value={importAudit.coverage.localities.toLocaleString("en-IN")}
                supportingText="Mapped neighborhoods"
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                tone="slate"
              />
              <AdminMetricCard
                label="Search Aliases"
                value={importAudit.coverage.aliases.toLocaleString("en-IN")}
                supportingText="Normalized spelling variants"
                icon={<History className="h-4 w-4" aria-hidden="true" />}
                tone="warning"
              />
            </section>

            <Card className="border-p25-neutral-200 bg-surface shadow-subtle">
              <CardContent className="space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-burgundy-200 bg-ivory-100 text-burgundy-700">
                      <Database className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-p25-neutral-900">
                        Canonical Hierarchy: Country → State / UT → District → City → Locality → Sub-locality
                      </p>
                      <p className="text-[11px] text-slate-blue-700">
                        Dataset source: {importAudit.coverage.sourceName} ({importAudit.coverage.sourceVersion}) · Dependency checks prevent orphaning active properties.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => setShowImportHistory((prev) => !prev)}
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {showImportHistory ? "Hide Import History" : `Import History (${importAudit.runs.length})`}
                    </span>
                  </Button>
                </div>

                {showImportHistory && importAudit.runs.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border border-p25-neutral-200">
                    <table role="table" className="p25-card-table w-full min-w-[640px] text-left text-xs">
                      <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10px] uppercase tracking-wider text-slate-blue-700">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Run / Version</th>
                          <th className="px-3 py-2 font-semibold">Coverage Verified</th>
                          <th className="px-3 py-2 font-semibold">Operations</th>
                          <th className="px-3 py-2 font-semibold">Completed</th>
                        </tr>
                      </thead>
                      <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                        {importAudit.runs.map((run) => (
                          <tr role="row" key={run.id}>
                            <td role="cell" className="px-3 py-2 font-mono text-[11px] text-p25-neutral-900">
                              {run.sourceVersion} ({run.mode})
                            </td>
                            <td role="cell" data-label="Coverage Verified" className="px-3 py-2 text-slate-blue-700">
                              {run.statesCount}S + {run.unionTerritoriesCount}UT · {run.districtsCount} Dist ·{" "}
                              {run.citiesCount.toLocaleString("en-IN")} Cities
                            </td>
                            <td role="cell" data-label="Operations" className="px-3 py-2 text-slate-blue-700">
                              +{run.insertedCount} ins · {run.preservedCount} preserved · {run.mergedDuplicatesCount} merged
                            </td>
                            <td role="cell" data-label="Completed" className="px-3 py-2 text-slate-blue-700">
                              {run.completedAt ? new Date(run.completedAt).toLocaleString("en-IN") : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : null}

        {/* Level Navigation Bar */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-subtle">
          {LEVEL_TABS.map((tab) => {
            const active = tab.value === level;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setLevel(tab.value);
                  setParentFilter(null);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                  active
                    ? "bg-burgundy-700 text-white shadow-subtle"
                    : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Hierarchy Breadcrumb Filter */}
        {parentFilter ? (
          <div className="flex items-center justify-between rounded-lg border border-accent/25 bg-accent-subtle/60 px-4 py-2 text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              <span>
                Filtered by parent: <strong>{parentFilter.label}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setParentFilter(null)}
              className="font-semibold text-accent hover:underline"
            >
              Show All
            </button>
          </div>
        ) : null}

        {/* Search & Status Filter */}
        <AdminDataTableToolbar
          searchValue={query}
          onSearchChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          searchPlaceholder="Search by name, pincode or other name..."
          searchLabel="Search locations"
          hasActiveFilters={Boolean(
            query.trim() ||
              statusFilter !== "ALL" ||
              parentFilter ||
              stateTypeFilter !== "ALL" ||
              stateIdFilter !== "ALL"
          )}
          onClearFilters={() => {
            setQuery("");
            setStatusFilter("ALL");
            setStateTypeFilter("ALL");
            setStateIdFilter("ALL");
            setParentFilter(null);
            setPage(1);
          }}
          resultSummary={`${total.toLocaleString("en-IN")} records`}
          filters={
            <div className="flex flex-wrap items-center gap-2">
              {level === "STATE" ? (
                <Select
                  value={stateTypeFilter}
                  onValueChange={(v) => {
                    setStateTypeFilter(v as typeof stateTypeFilter);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by administrative type" className="h-9 w-[170px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All (28 States + 8 UTs)</SelectItem>
                    <SelectItem value="STATE">States Only (28)</SelectItem>
                    <SelectItem value="UNION_TERRITORY">Union Territories (8)</SelectItem>
                  </SelectContent>
                </Select>
              ) : null}

              {(level === "DISTRICT" || level === "CITY") && states.length > 0 ? (
                <Select
                  value={stateIdFilter}
                  onValueChange={(v) => {
                    setStateIdFilter(v);
                    setParentFilter(null);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label="Filter by State or Union Territory" className="h-9 w-[200px] text-xs">
                    <SelectValue placeholder="All States / UTs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All 36 States &amp; UTs</SelectItem>
                    {states.map((st) => (
                      <SelectItem key={st.id} value={st.id}>
                        {st.name} ({st.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}

              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v as typeof statusFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by location status" className="h-9 w-[140px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active Only</SelectItem>
                  <SelectItem value="INACTIVE">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />

        {/* Location Table */}
        {loading ? (
          <AdminTableSkeleton
            rows={7}
            columns={5}
            showThumbnail={false}
            label="Loading location records..."
          />
        ) : rows.length === 0 ? (
          <AdminEmptyState
            icon={MapPin}
            title="No locations match these filters"
            description="Try another search, status or level."
            primaryAction={
              query.trim() || statusFilter !== "ALL" || parentFilter
                ? {
                    label: "Clear Filters",
                    onClick: () => {
                      setQuery("");
                      setStatusFilter("ALL");
                      setParentFilter(null);
                      setPage(1);
                    },
                  }
                : undefined
            }
          />
        ) : (
        <Card className="overflow-hidden border-border bg-surface shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border py-4">
            <CardTitle className="font-display text-base font-bold text-primary">
              {LEVEL_TABS.find((t) => t.value === level)?.label} ({total.toLocaleString()})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table role="table" className="p25-card-table w-full min-w-[840px] text-left text-sm">
                <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Name / Identifier</th>
                    <th className="px-4 py-3 font-semibold">Hierarchy / Parent</th>
                    <th className="px-4 py-3 font-semibold">Details / Aliases</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-border">
                  {rows.map((row) => {
                      const displayLabel = row.alias ?? row.name ?? row.code ?? row.id;
                      const parentBreadcrumbs =
                        level === "STATE"
                          ? `${row.type === "UNION_TERRITORY" ? "Union Territory" : "State"} · ${row.country?.name ?? "India"}`
                          : level === "DISTRICT"
                            ? `${row.state?.name ?? ""} (${row.state?.code ?? "IN"})`
                            : level === "CITY"
                              ? `${row.districtName ? `${row.districtName} Dist., ` : ""}${row.state?.name ?? ""} (${row.state?.code ?? "IN"})`
                              : level === "LOCALITY"
                                ? `${row.city?.name ?? ""}, ${row.city?.state?.name ?? ""}`
                                : level === "SUB_LOCALITY"
                                  ? `${row.locality?.name ?? ""}, ${row.locality?.city?.name ?? ""}`
                                  : level === "SEARCH_REGION"
                                    ? `${row.cities?.length ?? 0} linked cities`
                                    : level === "ALIAS"
                                      ? `${row.targetType}: ${
                                          row.city?.name ??
                                          row.locality?.name ??
                                          row.searchRegion?.name ??
                                          row.state?.name ??
                                          row.country?.name ??
                                          row.targetId
                                        }`
                                      : row.code;

                      return (
                        <tr role="row" key={row.id} className="hover:bg-surface-muted/30">
                          <td role="cell" className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              {level === "SEARCH_REGION" ? (
                                <Compass className="h-4 w-4 shrink-0 text-accent" />
                              ) : (
                                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                              )}
                              <div>
                                <p className="font-semibold text-foreground">{displayLabel}</p>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  {row.slug ?? row.normalizedAlias ?? row.code}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td role="cell" data-label="Hierarchy / Parent" className="px-4 py-3.5 text-xs text-muted-foreground">
                            {parentBreadcrumbs}
                          </td>

                          <td role="cell" data-label="Details / Aliases" className="px-4 py-3.5 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {row.isPopular ? (
                                <Badge variant="accent" className="text-[10px]">
                                  Popular
                                </Badge>
                              ) : null}
                              {row.settlementTypeLabel ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  {row.settlementTypeLabel}
                                </Badge>
                              ) : null}
                              {row.lgdCode ? (
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  LGD: {row.lgdCode}
                                </Badge>
                              ) : null}
                              {level === "STATE" && row._count ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  {row._count.districts ?? 0} Dist · {row._count.cities ?? 0} Cities
                                </Badge>
                              ) : null}
                              {level === "DISTRICT" && row._count ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  {row._count.cities ?? 0} Cities/Towns
                                </Badge>
                              ) : null}
                              {row.administrativeDistrict || row.district ? (
                                <Badge variant="outline" className="text-[10px]">
                                  Dist: {row.administrativeDistrict ?? row.district}
                                </Badge>
                              ) : null}
                              {row.pincode || (row.pincodes && row.pincodes.length > 0) ? (
                                <Badge variant="secondary" className="font-mono text-[10px]">
                                  PIN: {row.pincode ?? row.pincodes?.[0]}
                                  {row.pincodes && row.pincodes.length > 1
                                    ? ` +${row.pincodes.length - 1}`
                                    : ""}
                                </Badge>
                              ) : null}
                              {row.latitude && row.longitude ? (
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  GPS Verified
                                </Badge>
                              ) : null}
                              {row.aliases && row.aliases.length > 0 ? (
                                <span className="text-muted-foreground">
                                  Aliases: {row.aliases.map((a) => a.alias).join(", ")}
                                </span>
                              ) : null}
                            </div>
                          </td>

                          <td role="cell" data-label="Status" className="px-4 py-3.5">
                            <Badge variant={row.isActive ? "success" : "secondary"}>
                              {row.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>

                          <td role="cell" className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              {level === "STATE" ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-xs text-accent"
                                    onClick={() => {
                                      setLevel("DISTRICT");
                                      setStateIdFilter(row.id);
                                      setParentFilter(null);
                                      setPage(1);
                                    }}
                                  >
                                    Districts →
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-xs text-accent"
                                    onClick={() => {
                                      setLevel("CITY");
                                      setStateIdFilter(row.id);
                                      setParentFilter(null);
                                      setPage(1);
                                    }}
                                  >
                                    Cities →
                                  </Button>
                                </>
                              ) : null}
                              {level === "DISTRICT" ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-accent"
                                  onClick={() => {
                                    setLevel("CITY");
                                    setParentFilter({
                                      id: `dist:${row.id}`,
                                      label: `${row.name ?? "District"} District`,
                                      level: "CITY",
                                    });
                                    setPage(1);
                                  }}
                                >
                                  Towns →
                                </Button>
                              ) : null}
                              {level === "CITY" ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-accent"
                                  onClick={() => {
                                    setLevel("LOCALITY");
                                    setParentFilter({
                                      id: row.id,
                                      label: row.name ?? "City",
                                      level: "LOCALITY",
                                    });
                                    setPage(1);
                                  }}
                                >
                                  Localities →
                                </Button>
                              ) : null}
                              {level === "LOCALITY" ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2 text-xs text-accent"
                                  onClick={() => {
                                    setLevel("SUB_LOCALITY");
                                    setParentFilter({
                                      id: row.id,
                                      label: row.name ?? "Locality",
                                      level: "SUB_LOCALITY",
                                    });
                                    setPage(1);
                                  }}
                                >
                                  Sectors →
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2.5 text-xs"
                                onClick={() => openEditDrawer(row)}
                              >
                                <Pencil className="mr-1 h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs"
                                disabled={busy}
                                onClick={() => void toggleActive(row)}
                              >
                                {row.isActive ? "Disable" : "Enable"}
                              </Button>
                              <Button
                                aria-label="Remove"
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-muted-foreground hover:text-destructive"
                                onClick={() =>
                                  setConfirmTarget({
                                    id: row.id,
                                    label: displayLabel,
                                    mode: "DEACTIVATE",
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-section/40 px-4 py-3 text-xs text-muted-foreground">
              <span>
                Page {page} of {pageCount}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => void loadRows(page - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pageCount || loading}
                  onClick={() => void loadRows(page + 1)}
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}
      </div>

      {/* Add / Edit Location Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingRow ? `Edit ${level.replace("_", " ")}` : `Create ${level.replace("_", " ")}`}
            </SheetTitle>
            <SheetDescription>
              Canonical location records validate parent hierarchy, unique SEO slugs, and coordinate pairs.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={submitForm} className="mt-6 space-y-4">
            {level === "ALIAS" ? (
              <>
                {!editingRow ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Target Location Level</label>
                      <Select
                        value={formState.aliasTargetType}
                        onValueChange={(v) => {
                          const t = v as LocationAliasTargetTypeValue;
                          const pool =
                            t === "CITY"
                              ? cities
                              : t === "LOCALITY"
                                ? localities
                                : t === "SEARCH_REGION"
                                  ? regions
                                  : t === "STATE"
                                    ? states
                                    : countries;
                          setFormState((prev) => ({
                            ...prev,
                            aliasTargetType: t,
                            aliasTargetId: pool[0]?.id ?? "",
                          }));
                        }}
                      >
                        <SelectTrigger aria-label="Target Location Level">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CITY">City</SelectItem>
                          <SelectItem value="LOCALITY">Locality</SelectItem>
                          <SelectItem value="SEARCH_REGION">Search Region</SelectItem>
                          <SelectItem value="STATE">State / UT</SelectItem>
                          <SelectItem value="COUNTRY">Country</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Canonical Target</label>
                      <Select
                        value={formState.aliasTargetId}
                        onValueChange={(v) =>
                          setFormState((prev) => ({ ...prev, aliasTargetId: v }))
                        }
                      >
                        <SelectTrigger aria-label="Canonical Target">
                          <SelectValue placeholder="Select a record" />
                        </SelectTrigger>
                        <SelectContent>
                          {(formState.aliasTargetType === "CITY"
                            ? cities
                            : formState.aliasTargetType === "LOCALITY"
                              ? localities
                              : formState.aliasTargetType === "SEARCH_REGION"
                                ? regions
                                : formState.aliasTargetType === "STATE"
                                  ? states
                                  : countries
                          ).map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : null}
                <div className="space-y-1.5">
                  <label htmlFor="locations-console-search-alias" className="text-xs font-semibold">Search Alias</label>
                  <Input id="locations-console-search-alias"
                    required
                    value={formState.aliasText}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, aliasText: e.target.value }))
                    }
                    placeholder="e.g., Gurgaon"
                  />
                </div>
              </>
            ) : (
              <>
                {/* Parent Selector for State, District, City, Locality, Sub-locality, SearchRegion */}
                {level !== "COUNTRY" ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">
                      Parent{" "}
                      {level === "STATE" || level === "SEARCH_REGION"
                        ? "Country"
                        : level === "DISTRICT" || level === "CITY"
                          ? "State / UT"
                          : level === "LOCALITY"
                            ? "City"
                            : "Locality"}
                    </label>
                    <Select
                      value={formState.parentId}
                      onValueChange={(v) =>
                        setFormState((prev) => ({ ...prev, parentId: v }))
                      }
                    >
                      <SelectTrigger aria-label="Parent">
                        <SelectValue placeholder="Select parent location" />
                      </SelectTrigger>
                      <SelectContent>
                        {(level === "STATE" || level === "SEARCH_REGION"
                          ? countries
                          : level === "DISTRICT" || level === "CITY"
                            ? states
                            : level === "LOCALITY"
                              ? cities
                              : localities
                        ).map((parent) => (
                          <SelectItem key={parent.id} value={parent.id}>
                            {parent.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="locations-console-canonical-name" className="text-xs font-semibold">Canonical Name</label>
                    <Input id="locations-console-canonical-name"
                      required
                      value={formState.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setFormState((prev) => ({
                          ...prev,
                          name,
                          ...(editingRow ? {} : { slug: toSlug(name) }),
                        }));
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="locations-console-seo-slug" className="text-xs font-semibold">SEO Slug</label>
                    <Input id="locations-console-seo-slug"
                      required
                      value={formState.slug}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, slug: toSlug(e.target.value) }))
                      }
                      className="font-mono"
                    />
                  </div>
                </div>

                {level === "COUNTRY" || level === "STATE" || level === "SEARCH_REGION" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-code" className="text-xs font-semibold">Code</label>
                      <Input id="locations-console-code"
                        required
                        value={formState.code}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            code: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder={level === "COUNTRY" ? "IN" : level === "STATE" ? "MH" : "DELHI_NCR"}
                        className="font-mono"
                      />
                    </div>
                    {level === "STATE" ? (
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold">Type</label>
                        <Select
                          value={formState.stateType}
                          onValueChange={(v) =>
                            setFormState((prev) => ({
                              ...prev,
                              stateType: v as StateTypeValue,
                            }))
                          }
                        >
                          <SelectTrigger aria-label="Type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="STATE">State</SelectItem>
                            <SelectItem value="UNION_TERRITORY">Union Territory</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {level === "CITY" || level === "LOCALITY" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-administrative-district-optional" className="text-xs font-semibold">
                        Administrative District (Optional)
                      </label>
                      <Input id="locations-console-administrative-district-optional"
                        value={formState.district}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, district: e.target.value }))
                        }
                        placeholder="Leave blank if multi-district"
                      />
                    </div>
                    {level === "LOCALITY" ? (
                      <div className="space-y-1.5">
                        <label htmlFor="locations-console-verified-pincode-optional" className="text-xs font-semibold">
                          Verified Pincode (Optional)
                        </label>
                        <Input id="locations-console-verified-pincode-optional"
                          value={formState.pincode}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, pincode: e.target.value }))
                          }
                          placeholder="6 digits (e.g., 560066)"
                          className="font-mono"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {level === "SUB_LOCALITY" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Sub-locality Type</label>
                      <Select
                        value={formState.subLocalityType}
                        onValueChange={(v) =>
                          setFormState((prev) => ({
                            ...prev,
                            subLocalityType: v as SubLocalityTypeValue,
                          }))
                        }
                      >
                        <SelectTrigger aria-label="Sub-locality Type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SECTOR">Sector</SelectItem>
                          <SelectItem value="NEIGHBORHOOD">Neighborhood</SelectItem>
                          <SelectItem value="PHASE">Phase</SelectItem>
                          <SelectItem value="CORRIDOR">Corridor</SelectItem>
                          <SelectItem value="EXTENSION">Extension</SelectItem>
                          <SelectItem value="BLOCK">Block</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-verified-pincode-optional-2" className="text-xs font-semibold">
                        Verified Pincode (Optional)
                      </label>
                      <Input id="locations-console-verified-pincode-optional-2"
                        value={formState.pincode}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, pincode: e.target.value }))
                        }
                        placeholder="6 digits"
                        className="font-mono"
                      />
                    </div>
                  </div>
                ) : null}

                {level === "CITY" || level === "LOCALITY" || level === "SUB_LOCALITY" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-latitude-optional" className="text-xs font-semibold">Latitude (Optional)</label>
                      <Input id="locations-console-latitude-optional"
                        value={formState.latitude}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, latitude: e.target.value }))
                        }
                        placeholder="e.g., 28.4595"
                        className="font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-longitude-optional" className="text-xs font-semibold">Longitude (Optional)</label>
                      <Input id="locations-console-longitude-optional"
                        value={formState.longitude}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, longitude: e.target.value }))
                        }
                        placeholder="e.g., 77.0266"
                        className="font-mono"
                      />
                    </div>
                  </div>
                ) : null}

                {level === "SEARCH_REGION" ? (
                  <>
                    <div className="space-y-1.5">
                      <label htmlFor="locations-console-region-description" className="text-xs font-semibold">Region Description</label>
                      <textarea id="locations-console-region-description"
                        rows={2}
                        value={formState.description}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, description: e.target.value }))
                        }
                        className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-border p-3">
                      <span className="block text-xs font-semibold">
                        Member Cities in Search Region
                      </span>
                      <div className="grid max-h-40 grid-cols-2 gap-2 overflow-y-auto pt-1">
                        {cities.map((c) => {
                          const checked = formState.cityIds.includes(c.id);
                          return (
                            <label key={c.id} className="flex items-center gap-2 text-xs">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(s) =>
                                  setFormState((prev) => ({
                                    ...prev,
                                    cityIds: s
                                      ? [...prev.cityIds, c.id]
                                      : prev.cityIds.filter((id) => id !== c.id),
                                  }))
                                }
                              />
                              <span>{c.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : null}

                {level === "CITY" || level === "LOCALITY" || level === "SEARCH_REGION" ? (
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={formState.isPopular}
                      onCheckedChange={(s) =>
                        setFormState((prev) => ({ ...prev, isPopular: Boolean(s) }))
                      }
                    />
                    <span>Mark as popular location for discovery suggestions</span>
                  </label>
                ) : null}
              </>
            )}

            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={formState.isActive}
                onCheckedChange={(s) =>
                  setFormState((prev) => ({ ...prev, isActive: Boolean(s) }))
                }
              />
              <span>Active (offered in public location searches)</span>
            </label>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDrawerOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={busy}>
                {editingRow ? "Save Changes" : "Create Record"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Deactivate / Safe Delete Confirmation */}
      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Deactivate or Delete &ldquo;{confirmTarget?.label}&rdquo;
            </DialogTitle>
            <DialogDescription>
              Deactivating hides the location from public suggestions while preserving existing references. Permanent deletion succeeds only when no child localities, properties, or projects reference it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmTarget(null)}
            >
              Cancel
            </Button>
            {confirmTarget?.mode !== "DELETE" ? (
              <Button
                type="button"
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  confirmTarget &&
                  setConfirmTarget({ ...confirmTarget, mode: "DELETE" })
                }
              >
                Delete Permanently
              </Button>
            ) : null}
            <Button
              type="button"
              variant={confirmTarget?.mode === "DELETE" ? "destructive" : "accent"}
              disabled={busy}
              onClick={() => void executeConfirm()}
            >
              {confirmTarget?.mode === "DELETE"
                ? "Confirm Permanent Delete"
                : "Confirm Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  if (skipShell) {
    return locationWorkspaceBody;
  }

  return (
    <AdminShell
      title="Location Control Center"
      eyebrow="Content Management"
      description="States, districts, cities, localities, search regions and other names people search for."
      actions={
        <Button
          type="button"
          size="sm"
          onClick={openCreateDrawer}
          className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>
            Add {LEVEL_TABS.find((t) => t.value === level)?.label.replace(/ies$/, "y").replace(/s$/, "") ?? "Location"}
          </span>
        </Button>
      }
    >
      {locationWorkspaceBody}
    </AdminShell>
  );
}
