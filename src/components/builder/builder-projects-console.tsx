"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { POSSESSION_STATUSES, PRICING_MODES, PROJECT_TYPES } from "@/lib/projects/domain-validation";
import { formatIndianPrice } from "@/lib/utils/format";
import type { listBuilderProjects } from "@/modules/builder/service";

export type BuilderProjectsListData = Awaited<ReturnType<typeof listBuilderProjects>>;

export interface CanonicalCityOption {
  id: string;
  name: string;
  stateName: string;
  localities: Array<{ id: string; name: string }>;
}

export function BuilderProjectsConsole({
  initialData,
  cityOptions,
  defaultShowCreate = false,
}: {
  initialData: BuilderProjectsListData;
  cityOptions: CanonicalCityOption[];
  defaultShowCreate?: boolean;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [showCreate, setShowCreate] = React.useState(defaultShowCreate && initialData.canCreateProject);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Create draft form state
  const [name, setName] = React.useState("");
  const [projectType, setProjectType] = React.useState<string>("RESIDENTIAL_APARTMENT");
  const [possessionStatus, setPossessionStatus] = React.useState<string>("UNDER_CONSTRUCTION");
  const [selectedCityId, setSelectedCityId] = React.useState(cityOptions[0]?.id ?? "");
  const activeCity = cityOptions.find((c) => c.id === selectedCityId);
  const [selectedLocalityId, setSelectedLocalityId] = React.useState(
    cityOptions[0]?.localities[0]?.id ?? ""
  );
  const [pricingMode, setPricingMode] = React.useState<string>("RANGE");
  const [priceMin, setPriceMin] = React.useState("12500000");
  const [priceMax, setPriceMax] = React.useState("28500000");
  const [reraNo, setReraNo] = React.useState("");
  const [description, setDescription] = React.useState("");

  React.useEffect(() => {
    const city = cityOptions.find((c) => c.id === selectedCityId);
    if (city && !city.localities.some((l) => l.id === selectedLocalityId)) {
      setSelectedLocalityId(city.localities[0]?.id ?? "");
    }
  }, [selectedCityId, selectedLocalityId, cityOptions]);

  async function refreshList(overrides?: { q?: string; status?: string }) {
    const params = new URLSearchParams();
    const nextQ = overrides?.q ?? q;
    const nextStatus = overrides?.status ?? statusFilter;
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "ALL") params.set("status", nextStatus);
    const res = await fetch(`/api/builder/projects?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      setData(await res.json());
    }
  }

  async function handleCreateDraft(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        projectType,
        possessionStatus,
        cityId: selectedCityId,
        localityId: selectedLocalityId,
        pricingMode,
        description: description.trim(),
        reraRegistrationNo: reraNo.trim() || null,
      };
      if (pricingMode !== "PRICE_ON_REQUEST" && priceMin) {
        payload.priceRangeMin = Number(priceMin);
      }
      if (pricingMode === "RANGE" && priceMax) {
        payload.priceRangeMax = Number(priceMax);
      }

      const res = await fetch("/api/builder/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Unable to create project draft.",
        });
        return;
      }

      setName("");
      setDescription("");
      setReraNo("");
      setShowCreate(false);
      setFeedback({
        type: "success",
        text: `Draft project created cleanly (${json.slug}). Add phases, towers, and configurations before submitting for publication review.`,
      });
      await refreshList();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {data.organizationName} · Project Portfolio
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            My Authorized Projects ({data.totalCount})
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Create project drafts, manage towers/phases/configurations, update verified inventory,
            and submit changes for Super Admin &amp; RERA publication review.
          </p>
        </div>

        {data.canCreateProject ? (
          <Button
            type="button"
            variant="accent"
            onClick={() => setShowCreate((prev) => !prev)}
            className="gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{showCreate ? "Close Draft Form" : "Create Project Draft"}</span>
          </Button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {showCreate && data.canCreateProject ? (
        <Card className="border-accent/40 bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-lg">Create New Project Draft</CardTitle>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" />
              New projects always start as unpublished DRAFT under {data.organizationName} until reviewed and approved by Super Admin.
            </p>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleCreateDraft} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="builder-proj-name" className="mb-1 block text-xs font-semibold">
                  Project Name *
                </label>
                <input
                  id="builder-proj-name"
                  required
                  minLength={3}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Singhania Veranda Residences"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="builder-proj-type" className="mb-1 block text-xs font-semibold">
                  Project Type
                </label>
                <select
                  id="builder-proj-type"
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {PROJECT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-proj-possession" className="mb-1 block text-xs font-semibold">
                  Possession Status
                </label>
                <select
                  id="builder-proj-possession"
                  value={possessionStatus}
                  onChange={(e) => setPossessionStatus(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {POSSESSION_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-proj-city" className="mb-1 block text-xs font-semibold">
                  Canonical Indian City *
                </label>
                <select
                  id="builder-proj-city"
                  required
                  value={selectedCityId}
                  onChange={(e) => setSelectedCityId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {cityOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}, {c.stateName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-proj-locality" className="mb-1 block text-xs font-semibold">
                  Verified Locality *
                </label>
                <select
                  id="builder-proj-locality"
                  required
                  value={selectedLocalityId}
                  onChange={(e) => setSelectedLocalityId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {(activeCity?.localities ?? []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-proj-pricing" className="mb-1 block text-xs font-semibold">
                  Pricing Mode
                </label>
                <select
                  id="builder-proj-pricing"
                  value={pricingMode}
                  onChange={(e) => setPricingMode(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {PRICING_MODES.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-proj-rera" className="mb-1 block text-xs font-semibold">
                  RERA Registration No. (Optional — Unverified until Reviewed)
                </label>
                <input
                  id="builder-proj-rera"
                  value={reraNo}
                  onChange={(e) => setReraNo(e.target.value)}
                  placeholder="e.g. PRM/KA/RERA/..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                />
              </div>

              {pricingMode !== "PRICE_ON_REQUEST" ? (
                <>
                  <div>
                    <label htmlFor="builder-proj-pmin" className="mb-1 block text-xs font-semibold">
                      Minimum Price (INR)
                    </label>
                    <input
                      id="builder-proj-pmin"
                      type="number"
                      min={1}
                      value={priceMin}
                      onChange={(e) => setPriceMin(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  {pricingMode === "RANGE" ? (
                    <div>
                      <label htmlFor="builder-proj-pmax" className="mb-1 block text-xs font-semibold">
                        Maximum Price (INR)
                      </label>
                      <input
                        id="builder-proj-pmax"
                        type="number"
                        min={1}
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  ) : null}
                </>
              ) : null}

              <div className="sm:col-span-2">
                <label htmlFor="builder-proj-desc" className="mb-1 block text-xs font-semibold">
                  Project Overview (Min 20 characters) *
                </label>
                <textarea
                  id="builder-proj-desc"
                  required
                  minLength={20}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe architectural layout, open spaces, amenities, and verified connectivity..."
                  className="w-full rounded-lg border border-border bg-background p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="submit" variant="accent" disabled={busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Project Draft
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void refreshList({ q: e.currentTarget.value });
            }}
            placeholder="Search projects by name, slug, or RERA..."
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          aria-label="Filter projects by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            void refreshList({ status: e.target.value });
          }}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ACTIVE">Active</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <Button type="button" size="sm" variant="outline" onClick={() => void refreshList()}>
          Search
        </Button>
      </div>

      {/* Project List */}
      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <Building2 className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold">No Projects Found</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            Create your first project draft to manage phases, towers, unit configurations, and RERA disclosures.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((proj) => (
            <Card key={proj.id} className="border-border bg-surface shadow-subtle transition hover:border-accent/50">
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={proj.status === "ACTIVE" ? "success" : "outline"} className="text-[10px]">
                      {proj.status}
                    </Badge>
                    {proj.reviewStatus === "PENDING_REVIEW" ? (
                      <Badge variant="warning" className="text-[10px]">
                        In Review
                      </Badge>
                    ) : null}
                    <Badge variant="secondary" className="text-[10px]">
                      {proj.projectType.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground">v{proj.version}</span>
                </div>

                <div>
                  <Link
                    href={`/dashboard/builder/projects/${proj.id}`}
                    className="font-display text-lg font-bold text-foreground hover:text-accent hover:underline"
                  >
                    {proj.name}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 text-accent" />
                    <span>
                      {proj.locality}, {proj.city}
                      {proj.state ? `, ${proj.state}` : ""}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-xl border border-border bg-surface-subtle p-2.5 text-center text-[11px]">
                  <div>
                    <p className="font-bold text-foreground">{proj.phasesCount}</p>
                    <p className="text-muted-foreground">Phases</p>
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{proj.towersCount}</p>
                    <p className="text-muted-foreground">Towers</p>
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{proj.configurationsCount}</p>
                    <p className="text-muted-foreground">Configs</p>
                  </div>
                  <div>
                    <p className="font-bold text-foreground">
                      {proj.availableUnitsCount}/{proj.trackedUnitsCount}
                    </p>
                    <p className="text-muted-foreground">Avail/Units</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="font-semibold text-foreground">
                    {proj.priceRangeMin
                      ? `${formatIndianPrice(proj.priceRangeMin).compactFormatted}${
                          proj.priceRangeMax
                            ? ` – ${formatIndianPrice(proj.priceRangeMax).compactFormatted}`
                            : "+"
                        }`
                      : "Price on Request"}
                  </span>
                  <Button asChild size="sm" variant="outline" className="gap-1">
                    <Link href={`/dashboard/builder/projects/${proj.id}`}>
                      <span>Open Workspace</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
