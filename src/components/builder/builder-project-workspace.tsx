"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileImage,
  Hammer,
  Layers,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { getBuilderProjectDetail } from "@/modules/builder/service";

export type BuilderProjectDetailData = Awaited<ReturnType<typeof getBuilderProjectDetail>>;

type WorkspaceTab =
  | "overview"
  | "structure"
  | "inventory"
  | "media"
  | "rera"
  | "construction";

const UNIT_STATUSES = ["AVAILABLE", "RESERVED", "BOOKED", "SOLD", "BLOCKED"] as const;

export function BuilderProjectWorkspace({
  initialDetail,
}: {
  initialDetail: BuilderProjectDetailData;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [tab, setTab] = React.useState<WorkspaceTab>("overview");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Overview editor state
  const [editName, setEditName] = React.useState(detail.project.name);
  const [editDesc, setEditDesc] = React.useState(detail.project.description);
  const [editPriceMin, setEditPriceMin] = React.useState(
    detail.project.priceRangeMin ? String(detail.project.priceRangeMin) : ""
  );
  const [editPriceMax, setEditPriceMax] = React.useState(
    detail.project.priceRangeMax ? String(detail.project.priceRangeMax) : ""
  );
  const [reviewNotes, setReviewNotes] = React.useState("");

  // Phase & Tower forms
  const [phaseName, setPhaseName] = React.useState("");
  const [phaseNumber, setPhaseNumber] = React.useState("1");
  const [towerName, setTowerName] = React.useState("");
  const [towerFloors, setTowerFloors] = React.useState("18");
  const [towerUnits, setTowerUnits] = React.useState("72");
  const [towerPhaseId, setTowerPhaseId] = React.useState("");

  // Config & Unit forms
  const [cfgLabel, setCfgLabel] = React.useState("");
  const [cfgPropType, setCfgPropType] = React.useState("APARTMENT");
  const [cfgBhk, setCfgBhk] = React.useState("3");
  const [cfgCarpet, setCfgCarpet] = React.useState("1450");
  const [cfgPriceMin, setCfgPriceMin] = React.useState("16500000");
  const [cfgTowerId, setCfgTowerId] = React.useState("");

  const [unitNumber, setUnitNumber] = React.useState("");
  const [unitTowerId, setUnitTowerId] = React.useState("");
  const [unitCarpet, setUnitCarpet] = React.useState("1450");
  const [unitBasePrice, setUnitBasePrice] = React.useState("17200000");
  const [unitStatus, setUnitStatus] = React.useState<string>("AVAILABLE");

  // Media / Floor Plan form
  const [mediaTitle, setMediaTitle] = React.useState("");
  const [mediaKind, setMediaKind] = React.useState("FLOOR_PLAN");
  const [mediaUrl, setMediaUrl] = React.useState("/images/categories/apartments.jpg");
  const [mediaConfigId, setMediaConfigId] = React.useState("");
  const [mediaAuth, setMediaAuth] = React.useState("SANCTIONED_DRAWING");

  // RERA form
  const [reraRegNo, setReraRegNo] = React.useState(detail.project.reraRegistrationNo ?? "");
  const [reraState, setReraState] = React.useState(detail.location?.state ?? "Karnataka");
  const [reraAuthority, setReraAuthority] = React.useState("Karnataka RERA (K-RERA)");

  // Construction update form
  const [cuTitle, setCuTitle] = React.useState("");
  const [cuDate, setCuDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [cuStage, setCuStage] = React.useState("SUPERSTRUCTURE");
  const [cuKind, setCuKind] = React.useState("OBSERVED_SITE_FACT");
  const [cuSource, setCuSource] = React.useState("Site Engineer Monthly Log");
  const [cuDesc, setCuDesc] = React.useState("");

  async function reload(successText?: string) {
    const res = await fetch(`/api/builder/projects/${detail.project.id}`, { cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as BuilderProjectDetailData;
      setDetail(fresh);
      if (successText) setFeedback({ type: "success", text: successText });
      router.refresh();
    }
  }

  async function apiCall(
    url: string,
    method: "POST" | "PATCH" | "PUT" | "DELETE",
    body?: unknown,
    successText?: string
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Operation failed.",
        });
        return false;
      }
      await reload(successText);
      return true;
    } finally {
      setBusy(false);
    }
  }

  const tabs: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview & Review", icon: Building2 },
    { id: "structure", label: `Phases (${detail.phases.length}) & Towers (${detail.towers.length})`, icon: Layers },
    { id: "inventory", label: `Configs (${detail.configurations.length}) & Units (${detail.units.length})`, icon: ClipboardList },
    { id: "media", label: `Floor Plans & Media (${detail.mediaItems.length})`, icon: FileImage },
    { id: "rera", label: "RERA Governance", icon: ShieldCheck },
    { id: "construction", label: `Construction (${detail.constructionUpdates.length})`, icon: Hammer },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="space-y-2">
          <Link
            href="/dashboard/builder/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-foreground">
              {detail.project.name}
            </h1>
            <Badge variant={detail.project.status === "ACTIVE" ? "success" : "outline"}>
              {detail.project.status}
            </Badge>
            {detail.project.reviewStatus === "PENDING_REVIEW" ? (
              <Badge variant="warning">Submitted for Publication Review</Badge>
            ) : null}
            <Badge variant="secondary">{detail.project.projectType.replaceAll("_", " ")}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {detail.project.organizationName} · {detail.location?.locality}, {detail.location?.city} ·
            v{detail.project.version} · {detail.leadsCount} project enquir{detail.leadsCount === 1 ? "y" : "ies"}
          </p>
        </div>

        {/* Workspace Tab Navigation */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-border pt-3">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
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

      {/* TAB 1: OVERVIEW & REVIEW */}
      {tab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border-border bg-surface shadow-subtle lg:col-span-7">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">Project Details &amp; Pricing</CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiCall(
                    `/api/builder/projects/${detail.project.id}`,
                    "PATCH",
                    {
                      name: editName.trim(),
                      description: editDesc.trim(),
                      priceRangeMin: editPriceMin ? Number(editPriceMin) : null,
                      priceRangeMax: editPriceMax ? Number(editPriceMax) : null,
                      expectedVersion: detail.project.version,
                    },
                    "Project draft changes saved."
                  );
                }}
                className="space-y-4 text-xs"
              >
                <div>
                  <label htmlFor="builder-project-workspace-project-name" className="mb-1 block font-semibold">Project Name</label>
                  <input id="builder-project-workspace-project-name"
                    value={editName}
                    disabled={!detail.permissions.canEditProject}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="builder-project-workspace-min-price-inr" className="mb-1 block font-semibold">Min Price (INR)</label>
                    <input id="builder-project-workspace-min-price-inr"
                      type="number"
                      value={editPriceMin}
                      disabled={!detail.permissions.canEditProject}
                      onChange={(e) => setEditPriceMin(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="builder-project-workspace-max-price-inr" className="mb-1 block font-semibold">Max Price (INR)</label>
                    <input id="builder-project-workspace-max-price-inr"
                      type="number"
                      value={editPriceMax}
                      disabled={!detail.permissions.canEditProject}
                      onChange={(e) => setEditPriceMax(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="builder-project-workspace-overview-description" className="mb-1 block font-semibold">Overview Description</label>
                  <textarea id="builder-project-workspace-overview-description"
                    rows={4}
                    value={editDesc}
                    disabled={!detail.permissions.canEditProject}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-3 text-sm"
                  />
                </div>
                {detail.permissions.canEditProject ? (
                  <Button type="submit" disabled={busy}>
                    {busy ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                    Save Project Edits
                  </Button>
                ) : null}
              </form>
            </CardContent>
          </Card>

          <Card className="border-border bg-surface shadow-subtle lg:col-span-5">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <Send className="h-4 w-4 text-accent" />
                Publication Governance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5 text-xs">
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
                <p className="font-semibold">Controlled Publication Workflow</p>
                <p className="mt-1">
                  Builder accounts cannot directly publish projects live or self-verify RERA status.
                  Submit your updates for Super Admin &amp; RERA compliance review.
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-foreground">Publication Eligibility Checklist</p>
                {detail.publicationEligibility.errors.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Core publication requirements met.
                  </p>
                ) : (
                  detail.publicationEligibility.errors.map((err) => (
                    <p key={err} className="flex items-start gap-1.5 text-destructive">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{err}</span>
                    </p>
                  ))
                )}
              </div>

              {detail.permissions.canEditProject ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <textarea
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Optional notes for the property25 moderation team..."
                    className="w-full rounded-lg border border-border bg-background p-2.5 text-xs"
                  />
                  <Button
                    type="button"
                    variant="accent"
                    className="w-full gap-1.5"
                    disabled={busy}
                    onClick={() =>
                      void apiCall(
                        `/api/builder/projects/${detail.project.id}/submit-review`,
                        "POST",
                        {
                          action: "SUBMIT_FOR_REVIEW",
                          notes: reviewNotes.trim() || null,
                          expectedVersion: detail.project.version,
                        },
                        "Project submitted for Super Admin & RERA publication review."
                      )
                    }
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Changes for Review
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 2: PHASES & TOWERS */}
      {tab === "structure" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Project Phases ({detail.phases.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5 text-xs">
              {detail.permissions.canEditProject ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      `/api/builder/projects/${detail.project.id}/phases`,
                      "POST",
                      {
                        phaseName: phaseName.trim(),
                        phaseNumber: Number(phaseNumber) || 1,
                        phaseStatus: "ACTIVE",
                      },
                      `Phase "${phaseName.trim()}" created.`
                    );
                    if (ok) setPhaseName("");
                  }}
                  className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_80px_auto]"
                >
                  <input
                    required
                    value={phaseName}
                    onChange={(e) => setPhaseName(e.target.value)}
                    placeholder="Phase name (e.g. Phase 1 - East Wing)"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={phaseNumber}
                    onChange={(e) => setPhaseNumber(e.target.value)}
                    aria-label="Phase number"
                    className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    Add Phase
                  </Button>
                </form>
              ) : null}

              {detail.phases.length === 0 ? (
                <p className="text-muted-foreground">No project phases added yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.phases.map((ph) => (
                    <div key={ph.id} className="rounded-xl border border-border bg-surface-subtle p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          Phase {ph.phaseNumber}: {ph.phaseName}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {ph.phaseStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        RERA Status: {ph.reraVerificationStatus}
                        {ph.reraRegistrationNo ? ` · ${ph.reraRegistrationNo}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Towers / Blocks ({detail.towers.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5 text-xs">
              {!detail.project.supportsTowers ? (
                <p className="rounded-xl border border-border bg-surface-subtle p-3 text-muted-foreground">
                  Project type <strong>{detail.project.projectType.replaceAll("_", " ")}</strong> does
                  not use vertical towers. Manage plots or sectors under Unit Configurations.
                </p>
              ) : detail.permissions.canEditProject ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      `/api/builder/projects/${detail.project.id}/towers`,
                      "POST",
                      {
                        name: towerName.trim(),
                        totalFloors: Number(towerFloors) || 1,
                        totalUnits: towerUnits ? Number(towerUnits) : null,
                        phaseId: towerPhaseId || null,
                        towerType: "HIGH_RISE",
                        possessionStatus: "UNDER_CONSTRUCTION",
                      },
                      `Tower "${towerName.trim()}" added.`
                    );
                    if (ok) setTowerName("");
                  }}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  <input
                    required
                    value={towerName}
                    onChange={(e) => setTowerName(e.target.value)}
                    placeholder="Tower name (e.g. Tower A - Orchid)"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    value={towerFloors}
                    onChange={(e) => setTowerFloors(e.target.value)}
                    placeholder="Total Floors"
                    aria-label="Tower total floors"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={towerUnits}
                    onChange={(e) => setTowerUnits(e.target.value)}
                    placeholder="Total Units (optional)"
                    aria-label="Tower total units"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  {detail.phases.length > 0 ? (
                    <select
                      value={towerPhaseId}
                      onChange={(e) => setTowerPhaseId(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                    >
                      <option value="">No specific phase linked</option>
                      {detail.phases.map((ph) => (
                        <option key={ph.id} value={ph.id}>
                          {ph.phaseName}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                    Add Tower / Block
                  </Button>
                </form>
              ) : null}

              {detail.towers.length === 0 ? (
                <p className="text-muted-foreground">No towers registered for this project yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.towers.map((t) => (
                    <div key={t.id} className="rounded-xl border border-border bg-surface-subtle p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{t.name}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {t.totalFloors} Floors
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {t.towerType.replaceAll("_", " ")} · {t.possessionStatus.replaceAll("_", " ")}
                        {t.totalUnits ? ` · ${t.totalUnits} declared units` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 3: UNIT CONFIGURATIONS & INVENTORY AVAILABILITY */}
      {tab === "inventory" ? (
        <div className="space-y-6">
          {/* Genuine Inventory Summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Tracked Units", value: detail.inventorySummary.trackedUnitsTotal },
              { label: "Available", value: detail.inventorySummary.available },
              { label: "Reserved", value: detail.inventorySummary.reserved },
              { label: "Booked", value: detail.inventorySummary.booked },
              { label: "Sold", value: detail.inventorySummary.sold },
            ].map((item) => (
              <Card key={item.label} className="border-border bg-surface shadow-subtle">
                <CardContent className="p-3.5 text-center">
                  <p className="text-[11px] font-medium text-muted-foreground">{item.label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-foreground">{item.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Configurations */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="font-display text-base">
                  Unit Configurations ({detail.configurations.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-xs">
                {detail.permissions.canEditProject ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await apiCall(
                        `/api/builder/projects/${detail.project.id}/configurations`,
                        "POST",
                        {
                          configurationLabel: cfgLabel.trim(),
                          propertyCategory: "RESIDENTIAL",
                          propertyType: cfgPropType,
                          bhkConfig: cfgBhk ? Number(cfgBhk) : null,
                          carpetAreaSqft: Number(cfgCarpet) || 1000,
                          pricingMode: cfgPriceMin ? "STARTING_FROM" : "PRICE_ON_REQUEST",
                          priceMin: cfgPriceMin ? Number(cfgPriceMin) : null,
                          towerId: cfgTowerId || null,
                        },
                        `Configuration "${cfgLabel.trim()}" added.`
                      );
                      if (ok) setCfgLabel("");
                    }}
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    <input
                      required
                      value={cfgLabel}
                      onChange={(e) => setCfgLabel(e.target.value)}
                      placeholder="Label (e.g. 3 BHK Corner Type A)"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                    />
                    <input
                      value={cfgPropType}
                      onChange={(e) => setCfgPropType(e.target.value)}
                      placeholder="Property Type (APARTMENT / VILLA)"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={cfgBhk}
                      onChange={(e) => setCfgBhk(e.target.value)}
                      placeholder="BHK"
                      aria-label="Configuration BHK"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={cfgCarpet}
                      onChange={(e) => setCfgCarpet(e.target.value)}
                      placeholder="Carpet Area (sq.ft.)"
                      aria-label="Carpet area sq.ft."
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={cfgPriceMin}
                      onChange={(e) => setCfgPriceMin(e.target.value)}
                      placeholder="Starting Price (INR)"
                      aria-label="Configuration starting price"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    {detail.towers.length > 0 ? (
                      <select
                        value={cfgTowerId}
                        onChange={(e) => setCfgTowerId(e.target.value)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                      >
                        <option value="">Project-wide configuration</option>
                        {detail.towers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                      Add Unit Configuration
                    </Button>
                  </form>
                ) : null}

                {detail.configurations.length === 0 ? (
                  <p className="text-muted-foreground">No unit configurations defined yet.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.configurations.map((cfg) => (
                      <div key={cfg.id} className="rounded-xl border border-border bg-surface-subtle p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{cfg.configurationLabel}</span>
                          <Badge variant="outline" className="text-[10px]">
                            {cfg.carpetAreaSqft ? `${cfg.carpetAreaSqft} sq.ft. Carpet` : cfg.propertyType}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {cfg.priceMin
                            ? `From ${formatIndianPrice(cfg.priceMin).compactFormatted}`
                            : "Price on Request"}
                          {cfg.floorPlanUrl ? " · Floor Plan Attached" : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tracked Individual Units */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="font-display text-base">
                  Individual Unit Inventory ({detail.units.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-xs">
                {detail.permissions.canEditInventory ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await apiCall(
                        `/api/builder/projects/${detail.project.id}/units`,
                        "POST",
                        {
                          unitNumber: unitNumber.trim(),
                          towerId: unitTowerId || null,
                          carpetAreaSqft: Number(unitCarpet) || 1200,
                          basePrice: Number(unitBasePrice) || 15000000,
                          availabilityStatus: unitStatus,
                        },
                        `Unit ${unitNumber.trim()} added to tracked inventory.`
                      );
                      if (ok) setUnitNumber("");
                    }}
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    <input
                      required
                      value={unitNumber}
                      onChange={(e) => setUnitNumber(e.target.value)}
                      placeholder="Unit No. (e.g. A-1204)"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    <select
                      value={unitStatus}
                      onChange={(e) => setUnitStatus(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    >
                      {UNIT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={unitCarpet}
                      onChange={(e) => setUnitCarpet(e.target.value)}
                      placeholder="Carpet sq.ft."
                      aria-label="Unit carpet sq.ft."
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={unitBasePrice}
                      onChange={(e) => setUnitBasePrice(e.target.value)}
                      placeholder="Base Price (INR)"
                      aria-label="Unit base price"
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                    />
                    {detail.towers.length > 0 ? (
                      <select
                        value={unitTowerId}
                        onChange={(e) => setUnitTowerId(e.target.value)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                      >
                        <option value="">No specific tower</option>
                        {detail.towers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                      Add Tracked Unit
                    </Button>
                  </form>
                ) : null}

                {detail.units.length === 0 ? (
                  <p className="text-muted-foreground">
                    No individual units tracked yet. Availability counts are never fabricated from missing rows.
                  </p>
                ) : (
                  <div className="max-h-[360px] space-y-2 overflow-y-auto">
                    {detail.units.map((u) => (
                      <div
                        key={u.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle p-3"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            Unit {u.unitNumber} · {u.carpetAreaSqft} sq.ft.
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatIndianPrice(u.basePrice).compactFormatted}
                            {u.inventorySource ? ` · ${u.inventorySource}` : ""}
                          </p>
                        </div>
                        {detail.permissions.canEditInventory ? (
                          <select
                            aria-label={`Availability for unit ${u.unitNumber}`}
                            value={u.availabilityStatus}
                            disabled={busy}
                            onChange={(e) =>
                              void apiCall(
                                `/api/builder/projects/${detail.project.id}/units`,
                                "PATCH",
                                {
                                  unitId: u.id,
                                  availabilityStatus: e.target.value,
                                  inventorySource: "Developer Portal Inventory Update",
                                },
                                `Unit ${u.unitNumber} updated to ${e.target.value}.`
                              )
                            }
                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {UNIT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant="outline">{u.availabilityStatus}</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* TAB 4: FLOOR PLANS & MEDIA */}
      {tab === "media" ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">
              Floor Plans, Brochures &amp; Project Media ({detail.mediaItems.length})
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Builder uploads start as INTERNAL_PRIVATE pending moderation; unlinking preserves shared Media Library assets.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-5 text-xs">
            {detail.permissions.canEditProject ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    `/api/builder/projects/${detail.project.id}/media`,
                    "POST",
                    {
                      title: mediaTitle.trim(),
                      mediaKind,
                      url: mediaUrl.trim(),
                      configurationId: mediaConfigId || null,
                      mediaAuthenticity: mediaAuth,
                      visibility: "INTERNAL_PRIVATE",
                    },
                    `Attached ${mediaKind.replaceAll("_", " ")} "${mediaTitle.trim()}".`
                  );
                  if (ok) setMediaTitle("");
                }}
                className="grid gap-3 rounded-xl border border-border bg-surface-subtle p-4 sm:grid-cols-2"
              >
                <input
                  required
                  value={mediaTitle}
                  onChange={(e) => setMediaTitle(e.target.value)}
                  placeholder="Title (e.g. 3 BHK Type A Sanctioned Floor Plan)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <select
                  value={mediaKind}
                  onChange={(e) => setMediaKind(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="FLOOR_PLAN">Floor Plan</option>
                  <option value="BROCHURE">Project Brochure</option>
                  <option value="GALLERY">Project Gallery</option>
                  <option value="MASTER_PLAN">Master Plan</option>
                  <option value="CONSTRUCTION_PHOTO">Construction Photo</option>
                  <option value="RERA_DOCUMENT">RERA Document</option>
                </select>
                <input
                  required
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="Approved Media URL (/images/... or https://...)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <select
                  value={mediaAuth}
                  onChange={(e) => setMediaAuth(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="SANCTIONED_DRAWING">Sanctioned Drawing</option>
                  <option value="ACTUAL_PHOTOGRAPH">Actual Site Photograph</option>
                  <option value="ARCHITECTURAL_RENDERING">Architectural Rendering</option>
                  <option value="OFFICIAL_DOCUMENT">Official Document</option>
                </select>
                {detail.configurations.length > 0 ? (
                  <select
                    value={mediaConfigId}
                    onChange={(e) => setMediaConfigId(e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                  >
                    <option value="">Attach to Project (optional: pick a Unit Configuration)</option>
                    {detail.configurations.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.configurationLabel}
                      </option>
                    ))}
                  </select>
                ) : null}
                <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                  Attach Project Media
                </Button>
              </form>
            ) : null}

            {detail.mediaItems.length === 0 ? (
              <p className="text-muted-foreground">No project media or floor plans attached yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {detail.mediaItems.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {m.mediaKind.replaceAll("_", " ")}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {m.visibility}
                        </Badge>
                      </div>
                      <p className="truncate font-semibold text-foreground">{m.title}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {m.mediaAuthenticity.replaceAll("_", " ")} · {m.url}
                      </p>
                    </div>
                    {detail.permissions.canEditProject ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          void apiCall(
                            `/api/builder/projects/${detail.project.id}/media?mediaItemId=${encodeURIComponent(m.id)}`,
                            "DELETE",
                            undefined,
                            "Media unlinked from project (shared library asset preserved)."
                          )
                        }
                        aria-label={`Unlink ${m.title}`}
                        className="text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 5: RERA GOVERNANCE */}
      {tab === "rera" ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">
              RERA Registration Disclosure &amp; Verification Status
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Official verification badges are granted strictly after property25 compliance review against the State RERA portal.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-5 text-xs">
            {detail.permissions.canEditProject ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiCall(
                    `/api/builder/projects/${detail.project.id}/rera`,
                    "PUT",
                    {
                      reraRecords: [
                        {
                          registrationNumber: reraRegNo.trim(),
                          registrationState: reraState.trim(),
                          reraAuthority: reraAuthority.trim(),
                          verificationStatus: "NEEDS_REVIEW",
                        },
                      ],
                    },
                    "RERA disclosure submitted for platform compliance verification."
                  );
                }}
                className="grid gap-3 rounded-xl border border-border bg-surface-subtle p-4 sm:grid-cols-3"
              >
                <input
                  required
                  value={reraRegNo}
                  onChange={(e) => setReraRegNo(e.target.value)}
                  placeholder="RERA Registration Number"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <input
                  required
                  value={reraState}
                  onChange={(e) => setReraState(e.target.value)}
                  placeholder="State (e.g. Karnataka)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <input
                  required
                  value={reraAuthority}
                  onChange={(e) => setReraAuthority(e.target.value)}
                  placeholder="State RERA Authority"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <Button type="submit" size="sm" disabled={busy} className="sm:col-span-3">
                  Submit RERA Record for Verification
                </Button>
              </form>
            ) : null}

            {detail.project.reraRecords.length === 0 ? (
              <p className="text-muted-foreground">
                Primary RERA Ref: {detail.project.reraRegistrationNo ?? "Not yet submitted"}
              </p>
            ) : (
              <div className="space-y-2">
                {detail.project.reraRecords.map((rec, i) => (
                  <div key={rec.id ?? i} className="rounded-xl border border-border bg-background p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-foreground">
                        {rec.registrationNumber}
                      </span>
                      <Badge
                        variant={rec.verificationStatus === "VERIFIED" ? "success" : "warning"}
                        className="text-[10px]"
                      >
                        {rec.verificationStatus}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {rec.reraAuthority} ({rec.registrationState})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 6: CONSTRUCTION UPDATES */}
      {tab === "construction" ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">
              Construction Progress Updates ({detail.constructionUpdates.length})
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Builder updates are recorded as DRAFT with actual observation dates and source attribution for moderation review.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-5 text-xs">
            {detail.permissions.canEditProject ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    `/api/builder/projects/${detail.project.id}/construction-updates`,
                    "POST",
                    {
                      title: cuTitle.trim(),
                      observationDate: new Date(cuDate).toISOString(),
                      milestoneStage: cuStage,
                      informationKind: cuKind,
                      source: cuSource.trim(),
                      statusDescription: cuDesc.trim(),
                      publicationStatus: "DRAFT",
                    },
                    "Construction progress draft saved for review."
                  );
                  if (ok) {
                    setCuTitle("");
                    setCuDesc("");
                  }
                }}
                className="grid gap-3 rounded-xl border border-border bg-surface-subtle p-4 sm:grid-cols-2"
              >
                <input
                  required
                  minLength={3}
                  value={cuTitle}
                  onChange={(e) => setCuTitle(e.target.value)}
                  placeholder="Update title (e.g. Tower A 14th Slab Completed)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="date"
                  required
                  value={cuDate}
                  onChange={(e) => setCuDate(e.target.value)}
                  aria-label="Observation date"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <select
                  value={cuStage}
                  onChange={(e) => setCuStage(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="LAND_CLEARING">Land Clearing</option>
                  <option value="EXCAVATION">Excavation</option>
                  <option value="FOUNDATION">Foundation</option>
                  <option value="SUPERSTRUCTURE">Superstructure</option>
                  <option value="MEP_FINISHING">MEP &amp; Finishing</option>
                  <option value="OC_APPLIED">OC Applied</option>
                  <option value="READY_FOR_HANDOVER">Ready for Handover</option>
                </select>
                <select
                  value={cuKind}
                  onChange={(e) => setCuKind(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="OBSERVED_SITE_FACT">Observed Site Fact</option>
                  <option value="PLANNED_SCHEDULE">Planned Schedule</option>
                </select>
                <input
                  required
                  value={cuSource}
                  onChange={(e) => setCuSource(e.target.value)}
                  placeholder="Verification Source"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
                <textarea
                  required
                  minLength={10}
                  rows={2}
                  value={cuDesc}
                  onChange={(e) => setCuDesc(e.target.value)}
                  placeholder="Factual site observation without fabricated percentages..."
                  className="rounded-lg border border-border bg-background p-2.5 text-xs sm:col-span-2"
                />
                <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                  Submit Draft Update for Review
                </Button>
              </form>
            ) : null}

            {detail.constructionUpdates.length === 0 ? (
              <p className="text-muted-foreground">No construction updates logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.constructionUpdates.map((cu) => (
                  <div key={cu.id} className="rounded-xl border border-border bg-background p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{cu.title}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {cu.publicationStatus}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {cu.milestoneStage.replaceAll("_", " ")}
                        </Badge>
                      </div>
                    </div>
                    <p className="mt-1 text-muted-foreground">{cu.statusDescription}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Observed {new Date(cu.observationDate).toLocaleDateString("en-IN")} · Source: {cu.source}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
