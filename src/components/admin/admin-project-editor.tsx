"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  PlusCircle,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  INDIAN_STATE_RERA_AUTHORITIES,
  PROJECT_TYPES,
  projectTypeSupportsTowers,
  type ProjectTypeValue,
} from "@/lib/projects/domain-validation";

type EditorTab = "basics" | "rera" | "structure" | "media" | "publish";

interface DeveloperOption {
  id: string;
  name: string;
  status: string;
}

interface CityOption {
  id: string;
  name: string;
  stateName: string | null;
}

interface LocalityOption {
  id: string;
  name: string;
}

interface LoadedProjectBundle {
  project: {
    id: string;
    slug: string;
    name: string;
    organizationId: string;
    status: string;
    projectType: string;
    propertyCategories: string[];
    possessionStatus: string;
    description: string;
    totalAreaAcres: number | null;
    totalTowers: number | null;
    totalUnits: number | null;
    pricingMode: string;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    pricingSource: string | null;
    launchDate: string | null;
    possessionDate: string | null;
    coverImageUrl: string | null;
    brochureUrl: string | null;
    reraRegistrationNo: string | null;
    reraRecords: Array<{
      id?: string;
      registrationNumber: string;
      registrationState: string;
      reraAuthority: string;
      phaseScopeLabel?: string | null;
      registeredPromoter?: string | null;
      registrationStatus: string;
      verificationStatus: string;
      verificationSource?: string | null;
      lastCheckedAt?: string | null;
    }>;
    amenityCodes: string[];
    seoTitle: string | null;
    seoDescription: string | null;
    isFeatured: boolean;
    version: number;
  };
  location: {
    cityRefId: string | null;
    localityRefId: string | null;
    city: string;
    locality: string;
    state: string;
    subLocality: string | null;
    pincode: string | null;
  } | null;
  phases: Array<{
    id: string;
    phaseName: string;
    phaseNumber: number;
    phaseStatus: string;
    isReraRegisteredSeparately: boolean;
    reraRegistrationNo: string | null;
  }>;
  towers: Array<{
    id: string;
    name: string;
    phaseId?: string | null;
    totalFloors: number;
    totalUnits: number | null;
    towerType?: string;
    possessionStatus: string;
  }>;
  configurations: Array<{
    id: string;
    configurationLabel: string;
    propertyCategory: string;
    propertyType: string;
    bhkConfig: number | null;
    carpetAreaSqft: number | null;
    plotAreaSqft: number | null;
    pricingMode: string;
    priceMin: number | null;
    priceMax: number | null;
    floorPlanUrl: string | null;
  }>;
  mediaItems: Array<{
    id: string;
    title: string;
    url: string;
    mediaKind: string;
    galleryCategory: string | null;
    mediaAuthenticity: string;
    visibility: string;
  }>;
  constructionUpdates: Array<{
    id: string;
    title: string;
    observationDate: string;
    statusDescription: string;
    milestoneStage: string;
    informationKind: string;
    source: string;
    publicationStatus: string;
  }>;
  publicationEligibility: {
    eligible: boolean;
    errors: string[];
    warnings: string[];
  };
}

export function AdminProjectEditor({ projectId }: { projectId?: string }) {
  const router = useRouter();
  const isNew = !projectId;

  const [tab, setTab] = React.useState<EditorTab>("basics");
  const [loading, setLoading] = React.useState(Boolean(projectId));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [dirty, setDirty] = React.useState(false);

  const [developers, setDevelopers] = React.useState<DeveloperOption[]>([]);
  const [cities, setCities] = React.useState<CityOption[]>([]);
  const [localities, setLocalities] = React.useState<LocalityOption[]>([]);
  const [bundle, setBundle] = React.useState<LoadedProjectBundle | null>(null);

  // Core Project Form State
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [organizationId, setOrganizationId] = React.useState("");
  const [projectType, setProjectType] = React.useState<ProjectTypeValue>("RESIDENTIAL_APARTMENT");
  const [possessionStatus, setPossessionStatus] = React.useState("UNDER_CONSTRUCTION");
  const [cityId, setCityId] = React.useState("");
  const [localityId, setLocalityId] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [totalAreaAcres, setTotalAreaAcres] = React.useState("");
  const [totalTowers, setTotalTowers] = React.useState("");
  const [totalUnits, setTotalUnits] = React.useState("");
  const [pricingMode, setPricingMode] = React.useState("PRICE_ON_REQUEST");
  const [priceRangeMin, setPriceRangeMin] = React.useState("");
  const [priceRangeMax, setPriceRangeMax] = React.useState("");
  const [pricingSource, setPricingSource] = React.useState("");
  const [coverImageUrl, setCoverImageUrl] = React.useState("");
  const [brochureUrl, setBrochureUrl] = React.useState("");
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");

  // RERA draft entry
  const [reraNo, setReraNo] = React.useState("");
  const [reraState, setReraState] = React.useState("Karnataka");
  const [reraStatus, setReraStatus] = React.useState("NOT_CHECKED");
  const [reraSource, setReraSource] = React.useState("");

  // Nested quick-add states
  const [phaseName, setPhaseName] = React.useState("");
  const [phaseNumber, setPhaseNumber] = React.useState("1");
  const [towerName, setTowerName] = React.useState("");
  const [towerFloors, setTowerFloors] = React.useState("12");
  const [cfgLabel, setCfgLabel] = React.useState("");
  const [cfgType, setCfgType] = React.useState("APARTMENT");
  const [cfgBhk, setCfgBhk] = React.useState("3");
  const [cfgArea, setCfgArea] = React.useState("1450");
  const [cfgPrice, setCfgPrice] = React.useState("");
  const [mediaTitle, setMediaTitle] = React.useState("");
  const [mediaUrl, setMediaUrl] = React.useState("");
  const [mediaKind, setMediaKind] = React.useState("GALLERY");
  const [mediaAuth, setMediaAuth] = React.useState("ACTUAL_PHOTOGRAPH");
  const [mediaVis, setMediaVis] = React.useState("PUBLIC_APPROVED");
  const [updateTitle, setUpdateTitle] = React.useState("");
  const [updateDesc, setUpdateDesc] = React.useState("");
  const [updateSource, setUpdateSource] = React.useState("");
  const [updateKind, setUpdateKind] = React.useState("OBSERVED_SITE_FACT");

  const loadReferenceData = React.useCallback(async () => {
    try {
      const [devRes, cityRes] = await Promise.all([
        fetch("/api/admin/developers?pageSize=50", { cache: "no-store" }),
        fetch("/api/locations/cities?popularOnly=true&includeRegions=false&limit=40", {
          cache: "no-store",
        }),
      ]);
      if (devRes.ok) {
        const devJson = await devRes.json();
        setDevelopers(devJson.items ?? []);
      }
      if (cityRes.ok) {
        const cityJson = await cityRes.json();
        setCities(cityJson.items ?? []);
      }
    } catch {
      // Handled by main form notice if empty
    }
  }, []);

  const loadLocalitiesForCity = React.useCallback(async (targetCityId: string) => {
    if (!targetCityId) {
      setLocalities([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/locations/localities?cityId=${encodeURIComponent(targetCityId)}&limit=30`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        setLocalities(
          (json.items ?? []).filter((l: { kind?: string }) => l.kind === "LOCALITY")
        );
      }
    } catch {
      setLocalities([]);
    }
  }, []);

  const loadProject = React.useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(projectId)}`, {
        cache: "no-store",
      });
      const body = (await res.json()) as LoadedProjectBundle & { message?: string };
      if (!res.ok) throw new Error(body.message ?? "Could not load project.");
      setBundle(body);
      const p = body.project;
      setName(p.name);
      setSlug(p.slug);
      setOrganizationId(p.organizationId);
      setProjectType((p.projectType as ProjectTypeValue) || "RESIDENTIAL_APARTMENT");
      setPossessionStatus(p.possessionStatus);
      setDescription(p.description);
      setTotalAreaAcres(p.totalAreaAcres != null ? String(p.totalAreaAcres) : "");
      setTotalTowers(p.totalTowers != null ? String(p.totalTowers) : "");
      setTotalUnits(p.totalUnits != null ? String(p.totalUnits) : "");
      setPricingMode(p.pricingMode || "PRICE_ON_REQUEST");
      setPriceRangeMin(p.priceRangeMin != null ? String(p.priceRangeMin) : "");
      setPriceRangeMax(p.priceRangeMax != null ? String(p.priceRangeMax) : "");
      setPricingSource(p.pricingSource ?? "");
      setCoverImageUrl(p.coverImageUrl ?? "");
      setBrochureUrl(p.brochureUrl ?? "");
      setSeoTitle(p.seoTitle ?? "");
      setSeoDescription(p.seoDescription ?? "");
      if (body.location?.cityRefId) {
        setCityId(body.location.cityRefId);
        void loadLocalitiesForCity(body.location.cityRefId);
      }
      if (body.location?.localityRefId) {
        setLocalityId(body.location.localityRefId);
      }
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project.");
    } finally {
      setLoading(false);
    }
  }, [projectId, loadLocalitiesForCity]);

  React.useEffect(() => {
    void loadReferenceData();
    void loadProject();
  }, [loadReferenceData, loadProject]);

  const supportsTowers = projectTypeSupportsTowers(projectType);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        organizationId,
        projectType,
        propertyCategories: [
          projectType === "PLOTTED_DEVELOPMENT"
            ? "LAND_PLOTS"
            : projectType === "COMMERCIAL_OFFICE" || projectType === "RETAIL_DEVELOPMENT"
              ? "COMMERCIAL"
              : projectType === "MIXED_USE"
                ? "MIXED_USE"
                : "RESIDENTIAL",
        ],
        cityId,
        localityId,
        description: description.trim(),
        possessionStatus,
        totalAreaAcres: totalAreaAcres ? Number(totalAreaAcres) : null,
        totalTowers: supportsTowers && totalTowers ? Number(totalTowers) : null,
        totalUnits: totalUnits ? Number(totalUnits) : null,
        pricingMode,
        priceRangeMin: priceRangeMin ? Number(priceRangeMin) : null,
        priceRangeMax: priceRangeMax ? Number(priceRangeMax) : null,
        pricingSource: pricingSource.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        brochureUrl: brochureUrl.trim() || null,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        ...(bundle ? { expectedVersion: bundle.project.version } : {}),
      };

      const url = isNew
        ? "/api/admin/projects"
        : `/api/admin/projects/${encodeURIComponent(projectId!)}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save project.");

      setDirty(false);
      if (isNew && body.id) {
        router.push(`/admin/projects/${encodeURIComponent(body.id)}/edit`);
        return;
      }
      setNotice("Project draft saved safely.");
      await loadProject();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const postNested = async (endpoint: string, payload: unknown, successMsg: string, method = "POST") => {
    if (!projectId) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(projectId)}/${endpoint}`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Operation failed.");
      setNotice(successMsg);
      await loadProject();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nested update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRera = async () => {
    if (!projectId || !reraNo.trim()) return;
    const portal =
      INDIAN_STATE_RERA_AUTHORITIES[reraState.trim().toLowerCase()] ?? null;
    const nextRecords = [
      ...(bundle?.project.reraRecords ?? []),
      {
        registrationNumber: reraNo.trim(),
        registrationState: reraState.trim(),
        reraAuthority: portal?.name ?? `${reraState.trim()} RERA`,
        officialVerificationUrl: portal?.portalUrl ?? null,
        registrationStatus: "REGISTERED",
        verificationStatus: reraStatus,
        verificationSource: reraSource.trim() || null,
        lastCheckedAt: reraStatus === "VERIFIED" ? new Date().toISOString() : null,
      },
    ];
    await postNested("rera", { reraRecords: nextRecords }, "RERA registration record saved.", "PUT");
    setReraNo("");
    setReraSource("");
  };

  const handleStatusTransition = async (nextStatus: string) => {
    if (!projectId || !bundle) return;
    await postNested(
      "status",
      { status: nextStatus, expectedVersion: bundle.project.version },
      `Project status updated to ${nextStatus}.`,
      "PATCH"
    );
  };

  return (
    <AdminShell
      title={isNew ? "Create Project Draft" : `Edit Project: ${bundle?.project.name ?? "..."}`}
      eyebrow="Project Studio"
      description="Structured real estate project builder with developer governance, canonical India locations, RERA verification controls, towers, unit configurations, and media."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <Badge variant="warning" className="text-[11px]">
              Unsaved Changes
            </Badge>
          ) : null}
          {!isNew ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={`/admin/projects/${projectId}/preview`}>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Private Preview</span>
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/projects">All Projects</Link>
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading project details...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {error ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-900">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{notice}</span>
            </div>
          ) : null}

          {/* Responsive Section Navigation */}
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {(
              [
                { id: "basics", label: "1. Basics & Location", icon: Building2 },
                { id: "rera", label: "2. RERA Governance", icon: ShieldCheck, disabled: isNew },
                { id: "structure", label: "3. Phases, Towers & Configs", icon: Layers, disabled: isNew },
                { id: "media", label: "4. Gallery, Plans & Brochures", icon: ImageIcon, disabled: isNew },
                { id: "publish", label: "5. Construction & Publish", icon: FileText, disabled: isNew },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={tab === item.id ? "accent" : "outline"}
                  disabled={"disabled" in item && item.disabled}
                  onClick={() => setTab(item.id)}
                  className="gap-1.5 text-xs"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </div>

          {tab === "basics" ? (
            <form onSubmit={(e) => void handleSaveProject(e)} className="space-y-4">
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader>
                  <CardTitle className="text-base">Project Identity, Developer &amp; Location</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Project Name *</label>
                    <Input
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="e.g. Horizon Greens Phase 1"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="admin-project-editor-canonical-slug" className="font-semibold text-primary">Canonical Slug</label>
                    <Input id="admin-project-editor-canonical-slug"
                      value={slug}
                      onChange={(e) => {
                        setSlug(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="auto-generated-from-name-and-city"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Developer Organization *</label>
                    <Select
                      value={organizationId}
                      onValueChange={(v) => {
                        setOrganizationId(v);
                        setDirty(true);
                      }}
                    >
                      <SelectTrigger aria-label="Developer Organization">
                        <SelectValue placeholder="Select developer..." />
                      </SelectTrigger>
                      <SelectContent>
                        {developers.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name} ({d.status})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Project Type *</label>
                    <Select
                      value={projectType}
                      onValueChange={(v) => {
                        setProjectType(v as ProjectTypeValue);
                        setDirty(true);
                      }}
                    >
                      <SelectTrigger aria-label="Project Type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROJECT_TYPES.map((pt) => (
                          <SelectItem key={pt} value={pt}>
                            {pt.replaceAll("_", " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Canonical City *</label>
                    <Select
                      value={cityId}
                      onValueChange={(v) => {
                        setCityId(v);
                        setLocalityId("");
                        setDirty(true);
                        void loadLocalitiesForCity(v);
                      }}
                    >
                      <SelectTrigger aria-label="Canonical City">
                        <SelectValue placeholder="Select Indian city..." />
                      </SelectTrigger>
                      <SelectContent>
                        {cities.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} {c.stateName ? `(${c.stateName})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Canonical Locality *</label>
                    <Select
                      value={localityId}
                      onValueChange={(v) => {
                        setLocalityId(v);
                        setDirty(true);
                      }}
                    >
                      <SelectTrigger aria-label="Canonical Locality">
                        <SelectValue placeholder="Select locality..." />
                      </SelectTrigger>
                      <SelectContent>
                        {localities.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Possession Stage</label>
                    <Select
                      value={possessionStatus}
                      onValueChange={(v) => {
                        setPossessionStatus(v);
                        setDirty(true);
                      }}
                    >
                      <SelectTrigger aria-label="Possession Stage">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NEW_LAUNCH">New Launch</SelectItem>
                        <SelectItem value="UNDER_CONSTRUCTION">Under Construction</SelectItem>
                        <SelectItem value="READY_TO_MOVE">Ready to Move</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-primary">Pricing Mode</label>
                    <Select
                      value={pricingMode}
                      onValueChange={(v) => {
                        setPricingMode(v);
                        setDirty(true);
                      }}
                    >
                      <SelectTrigger aria-label="Pricing Mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PRICE_ON_REQUEST">Price on Request</SelectItem>
                        <SelectItem value="STARTING_FROM">Starting From</SelectItem>
                        <SelectItem value="RANGE">Price Range (Min – Max)</SelectItem>
                        <SelectItem value="EXACT">Exact Asking Price</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {pricingMode !== "PRICE_ON_REQUEST" ? (
                    <>
                      <div className="space-y-1">
                        <label htmlFor="admin-project-editor-min-price-inr-gt-0" className="font-semibold text-primary">Min Price (INR, &gt; ₹0)</label>
                        <Input id="admin-project-editor-min-price-inr-gt-0"
                          type="number"
                          min={1}
                          value={priceRangeMin}
                          onChange={(e) => {
                            setPriceRangeMin(e.target.value);
                            setDirty(true);
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="admin-project-editor-max-price-inr" className="font-semibold text-primary">Max Price (INR)</label>
                        <Input id="admin-project-editor-max-price-inr"
                          type="number"
                          min={1}
                          value={priceRangeMax}
                          onChange={(e) => {
                            setPriceRangeMax(e.target.value);
                            setDirty(true);
                          }}
                        />
                      </div>
                    </>
                  ) : null}
                  <div className="space-y-1">
                    <label htmlFor="admin-project-editor-total-land-area-acres" className="font-semibold text-primary">Total Land Area (Acres)</label>
                    <Input id="admin-project-editor-total-land-area-acres"
                      type="number"
                      step="0.01"
                      value={totalAreaAcres}
                      onChange={(e) => {
                        setTotalAreaAcres(e.target.value);
                        setDirty(true);
                      }}
                    />
                  </div>
                  {supportsTowers ? (
                    <div className="space-y-1">
                      <label htmlFor="admin-project-editor-documented-towers-count" className="font-semibold text-primary">Documented Towers Count</label>
                      <Input id="admin-project-editor-documented-towers-count"
                        type="number"
                        min={0}
                        value={totalTowers}
                        onChange={(e) => {
                          setTotalTowers(e.target.value);
                          setDirty(true);
                        }}
                      />
                    </div>
                  ) : null}
                  <div className="space-y-1">
                    <label htmlFor="admin-project-editor-cover-image-url-https-or-images" className="font-semibold text-primary">Cover Image URL (HTTPS or /images/)</label>
                    <Input id="admin-project-editor-cover-image-url-https-or-images"
                      value={coverImageUrl}
                      onChange={(e) => {
                        setCoverImageUrl(e.target.value);
                        setDirty(true);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="admin-project-editor-approved-brochure-url" className="font-semibold text-primary">Approved Brochure URL</label>
                    <Input id="admin-project-editor-approved-brochure-url"
                      value={brochureUrl}
                      onChange={(e) => {
                        setBrochureUrl(e.target.value);
                        setDirty(true);
                      }}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="admin-project-editor-project-overview-min-20-chars" className="font-semibold text-primary">Project Overview (min 20 chars) *</label>
                    <textarea id="admin-project-editor-project-overview-min-20-chars"
                      required
                      rows={4}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full rounded-lg border border-border bg-surface p-2.5 text-xs focus:border-accent focus:outline-none"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" variant="accent" disabled={saving} className="gap-1.5">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>{isNew ? "Create Draft Project" : "Save Draft Changes"}</span>
                </Button>
              </div>
            </form>
          ) : null}

          {tab === "rera" && bundle ? (
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader>
                <CardTitle className="text-base">RERA Registrations &amp; Verification Governance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <p className="text-muted-foreground">
                  Never mark a registration as VERIFIED without recording the official state RERA portal
                  verification source and check timestamp.
                </p>
                {bundle.project.reraRecords.length > 0 ? (
                  <div className="space-y-2">
                    {bundle.project.reraRecords.map((r, i) => (
                      <div key={r.id ?? i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-section/50 p-3">
                        <div>
                          <p className="font-mono font-bold text-primary">{r.registrationNumber}</p>
                          <p className="text-muted-foreground">{r.reraAuthority} · {r.registrationState}</p>
                        </div>
                        <Badge variant={r.verificationStatus === "VERIFIED" ? "success" : "outline"}>
                          {r.verificationStatus}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
                  <Input
                    value={reraNo}
                    onChange={(e) => setReraNo(e.target.value)}
                    placeholder="RERA Registration Number"
                  />
                  <Input
                    value={reraState}
                    onChange={(e) => setReraState(e.target.value)}
                    placeholder="State (e.g. Karnataka, Maharashtra)"
                  />
                  <Select value={reraStatus} onValueChange={setReraStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NOT_CHECKED">NOT_CHECKED</SelectItem>
                      <SelectItem value="NEEDS_REVIEW">NEEDS_REVIEW</SelectItem>
                      <SelectItem value="VERIFIED">VERIFIED (Requires Source)</SelectItem>
                      <SelectItem value="NOT_FOUND">NOT_FOUND</SelectItem>
                      <SelectItem value="NOT_APPLICABLE">NOT_APPLICABLE</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={reraSource}
                    onChange={(e) => setReraSource(e.target.value)}
                    placeholder="Verification source reference (required for VERIFIED)"
                  />
                  <div className="sm:col-span-2">
                    <Button type="button" variant="accent" size="sm" disabled={saving || !reraNo.trim()} onClick={() => void handleSaveRera()}>
                      Add RERA Record
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {tab === "structure" && bundle ? (
            <div className="space-y-4 text-xs">
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader>
                  <CardTitle className="text-base">Project Phases ({bundle.phases.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Input className="max-w-xs" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} placeholder="Phase Name (e.g. Phase 1)" />
                    <Input className="w-24" type="number" min={1} value={phaseNumber} onChange={(e) => setPhaseNumber(e.target.value)} />
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      disabled={saving || !phaseName.trim()}
                      onClick={async () => {
                        await postNested("phases", { phaseName: phaseName.trim(), phaseNumber: Number(phaseNumber) || 1 }, "Phase added.");
                        setPhaseName("");
                      }}
                    >
                      <PlusCircle className="mr-1 h-3.5 w-3.5" /> Add Phase
                    </Button>
                  </div>
                  {bundle.phases.map((ph) => (
                    <div key={ph.id} className="flex items-center justify-between rounded-lg border border-border bg-section/50 px-3 py-2">
                      <span className="font-semibold text-primary">{ph.phaseName} (#{ph.phaseNumber})</span>
                      <Badge variant="outline">{ph.phaseStatus}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {supportsTowers ? (
                <Card className="border-border bg-surface shadow-subtle">
                  <CardHeader>
                    <CardTitle className="text-base">Towers &amp; Blocks ({bundle.towers.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Input className="max-w-xs" value={towerName} onChange={(e) => setTowerName(e.target.value)} placeholder="Tower Name (e.g. Tower A)" />
                      <Input className="w-28" type="number" min={1} value={towerFloors} onChange={(e) => setTowerFloors(e.target.value)} placeholder="Floors" />
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={saving || !towerName.trim()}
                        onClick={async () => {
                          await postNested("towers", { name: towerName.trim(), totalFloors: Number(towerFloors) || 1 }, "Tower added.");
                          setTowerName("");
                        }}
                      >
                        <PlusCircle className="mr-1 h-3.5 w-3.5" /> Add Tower
                      </Button>
                    </div>
                    {bundle.towers.map((t) => (
                      <div key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-section/50 px-3 py-2">
                        <span className="font-semibold text-primary">{t.name} · {t.totalFloors} Floors</span>
                        <Badge variant="outline">{t.possessionStatus}</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : null}

              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader>
                  <CardTitle className="text-base">Unit Configurations ({bundle.configurations.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                    <Input value={cfgLabel} onChange={(e) => setCfgLabel(e.target.value)} placeholder="Label (e.g. 3 BHK Grande)" />
                    <Input value={cfgType} onChange={(e) => setCfgType(e.target.value)} placeholder="Type (APARTMENT / PLOT)" />
                    <Input type="number" value={cfgBhk} onChange={(e) => setCfgBhk(e.target.value)} placeholder="BHK (optional)" />
                    <Input type="number" value={cfgArea} onChange={(e) => setCfgArea(e.target.value)} placeholder="Area (sq.ft.)" />
                    <Input type="number" value={cfgPrice} onChange={(e) => setCfgPrice(e.target.value)} placeholder="Price INR (optional)" />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    disabled={saving || !cfgLabel.trim() || !cfgArea}
                    onClick={async () => {
                      await postNested(
                        "configurations",
                        {
                          configurationLabel: cfgLabel.trim(),
                          propertyType: cfgType.trim() || "APARTMENT",
                          bhkConfig: cfgBhk ? Number(cfgBhk) : null,
                          carpetAreaSqft: Number(cfgArea),
                          pricingMode: cfgPrice ? "STARTING_FROM" : "PRICE_ON_REQUEST",
                          priceMin: cfgPrice ? Number(cfgPrice) : null,
                        },
                        "Unit configuration added."
                      );
                      setCfgLabel("");
                    }}
                  >
                    <PlusCircle className="mr-1 h-3.5 w-3.5" /> Add Unit Configuration
                  </Button>

                  {bundle.configurations.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-section/50 px-3 py-2">
                      <span className="font-semibold text-primary">
                        {c.configurationLabel} ({c.propertyType}) · {c.carpetAreaSqft ?? c.plotAreaSqft} sq.ft.
                      </span>
                      <Badge variant="outline">{c.pricingMode}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          ) : null}

          {tab === "media" && bundle ? (
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader>
                <CardTitle className="text-base">Galleries, Floor Plans &amp; Brochures ({bundle.mediaItems.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input value={mediaTitle} onChange={(e) => setMediaTitle(e.target.value)} placeholder="Media Title" />
                  <Input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="Approved HTTPS or /uploads/ URL" />
                  <Select value={mediaKind} onValueChange={setMediaKind}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GALLERY">Gallery Image</SelectItem>
                      <SelectItem value="FLOOR_PLAN">Floor Plan</SelectItem>
                      <SelectItem value="BROCHURE">Official Brochure</SelectItem>
                      <SelectItem value="MASTER_PLAN">Master Plan</SelectItem>
                      <SelectItem value="RERA_DOCUMENT">RERA Document</SelectItem>
                      <SelectItem value="CONSTRUCTION_PHOTO">Construction Photo</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={mediaAuth} onValueChange={setMediaAuth}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTUAL_PHOTOGRAPH">Actual Photograph</SelectItem>
                      <SelectItem value="ARCHITECTURAL_RENDERING">Architectural Rendering</SelectItem>
                      <SelectItem value="SANCTIONED_DRAWING">Sanctioned Drawing</SelectItem>
                      <SelectItem value="OFFICIAL_DOCUMENT">Official Document</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={mediaVis} onValueChange={setMediaVis}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PUBLIC_APPROVED">Public Approved</SelectItem>
                      <SelectItem value="INTERNAL_PRIVATE">Internal Private</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    disabled={saving || !mediaTitle.trim() || !mediaUrl.trim()}
                    onClick={async () => {
                      await postNested(
                        "media",
                        {
                          title: mediaTitle.trim(),
                          url: mediaUrl.trim(),
                          mediaKind,
                          mediaAuthenticity: mediaAuth,
                          visibility: mediaVis,
                        },
                        "Media attached."
                      );
                      setMediaTitle("");
                      setMediaUrl("");
                    }}
                  >
                    Attach Project Media
                  </Button>
                </div>

                {bundle.mediaItems.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-section/50 px-3 py-2">
                    <div>
                      <p className="font-semibold text-primary">{m.title}</p>
                      <p className="text-muted-foreground">{m.mediaKind} · {m.mediaAuthenticity} · {m.visibility}</p>
                    </div>
                    <Button
                      aria-label="Remove"
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await fetch(
                          `/api/admin/projects/${encodeURIComponent(projectId!)}/media?mediaItemId=${encodeURIComponent(m.id)}`,
                          { method: "DELETE" }
                        );
                        await loadProject();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {tab === "publish" && bundle ? (
            <div className="space-y-4 text-xs">
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader>
                  <CardTitle className="text-base">Construction Progress Updates ({bundle.constructionUpdates.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input value={updateTitle} onChange={(e) => setUpdateTitle(e.target.value)} placeholder="Update Title" />
                    <Input value={updateSource} onChange={(e) => setUpdateSource(e.target.value)} placeholder="Verified Source (e.g. Site Engineer Inspection)" />
                    <Select value={updateKind} onValueChange={setUpdateKind}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OBSERVED_SITE_FACT">Observed Site Fact</SelectItem>
                        <SelectItem value="PLANNED_SCHEDULE">Planned Schedule</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input value={updateDesc} onChange={(e) => setUpdateDesc(e.target.value)} placeholder="Factual status description (min 10 chars)" />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    disabled={saving || !updateTitle.trim() || !updateDesc.trim() || !updateSource.trim()}
                    onClick={async () => {
                      await postNested(
                        "construction-updates",
                        {
                          title: updateTitle.trim(),
                          statusDescription: updateDesc.trim(),
                          source: updateSource.trim(),
                          informationKind: updateKind,
                          observationDate: new Date().toISOString(),
                          publicationStatus: "DRAFT",
                        },
                        "Construction update saved."
                      );
                      setUpdateTitle("");
                      setUpdateDesc("");
                      setUpdateSource("");
                    }}
                  >
                    Record Construction Update
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader>
                  <CardTitle className="text-base">Publication Eligibility &amp; Lifecycle Controls</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-primary">Current Status:</span>
                    <Badge variant={bundle.project.status === "ACTIVE" ? "success" : "outline"}>
                      {bundle.project.status}
                    </Badge>
                    <span className="text-muted-foreground">Version {bundle.project.version}</span>
                  </div>

                  {bundle.publicationEligibility.errors.length > 0 ? (
                    <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-red-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-3.5 w-3.5 text-red-600" /> Blocking Publication Issues
                      </p>
                      <ul className="list-disc pl-4">
                        {bundle.publicationEligibility.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>All publication eligibility checks passed.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      disabled={saving || !bundle.publicationEligibility.eligible}
                      onClick={() => void handleStatusTransition("ACTIVE")}
                    >
                      Publish Live (ACTIVE)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving || bundle.project.status === "DRAFT"}
                      onClick={() => void handleStatusTransition("DRAFT")}
                    >
                      Unpublish to DRAFT
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving || bundle.project.status === "ARCHIVED"}
                      onClick={() => void handleStatusTransition("ARCHIVED")}
                    >
                      Archive Project
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : null}
        </div>
      )}
    </AdminShell>
  );
}
