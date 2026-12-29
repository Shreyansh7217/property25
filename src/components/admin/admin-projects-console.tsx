"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Eye,
  FileEdit,
  Layers,
  MapPin,
  Pencil,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import {
  AdminFamilyStatusBadge,
  AdminMetricCard,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminSlideDrawer,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminPropertySubnav,
  formatAdminShortDate,
} from "@/components/admin/property-management-primitives";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatIndianPrice } from "@/lib/utils/format";
import { formatCodeWords } from "@/lib/property/listing-words";

export interface ProjectRowItem {
  id: string;
  slug: string;
  name: string;
  status: string;
  projectType: string;
  possessionStatus: string;
  developerId: string;
  developerName: string;
  developerStatus: string;
  city: string;
  locality: string;
  state: string;
  reraRegistrationNo: string | null;
  priceRangeMin: number | null;
  priceRangeMax: number | null;
  towersCount: number;
  configurationsCount: number;
  phasesCount: number;
  version: number;
  updatedAt: string;
}

export interface AdminProjectsInitialData {
  items: ProjectRowItem[];
  totalCount: number;
  statusCounts: Record<string, number>;
}

function formatProjectPriceRange(min: number | null, max: number | null): string {
  if (min && max && min > 0 && max > 0) {
    return `${formatIndianPrice(min).compactFormatted} – ${formatIndianPrice(max).compactFormatted}`;
  }
  if (min && min > 0) {
    return `From ${formatIndianPrice(min).compactFormatted}`;
  }
  return "Price on Request";
}

export function AdminProjectsConsole({
  initialData,
  skipShell = false,
}: {
  initialData?: AdminProjectsInitialData;
  skipShell?: boolean;
} = {}) {
  const [items, setItems] = React.useState<ProjectRowItem[]>(initialData?.items ?? []);
  const [statusCounts, setStatusCounts] = React.useState<Record<string, number>>(
    initialData?.statusCounts ?? {}
  );
  const [totalCount, setTotalCount] = React.useState(initialData?.totalCount ?? 0);
  const [q, setQ] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [projectType, setProjectType] = React.useState("ALL");
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState("");
  const [drawerProject, setDrawerProject] = React.useState<ProjectRowItem | null>(null);
  const skipFirstFetchRef = React.useRef(Boolean(initialData));

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(q.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [q]);

  const loadProjects = React.useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ status, projectType });
        if (debouncedQ) params.set("q", debouncedQ);
        const res = await fetch(`/api/admin/projects?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load projects.");
        setItems(body.items ?? []);
        setTotalCount(body.totalCount ?? 0);
        setStatusCounts(body.statusCounts ?? {});
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load projects.");
      } finally {
        setLoading(false);
      }
    },
    [debouncedQ, status, projectType]
  );

  React.useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    const controller = new AbortController();
    void loadProjects(controller.signal);
    return () => controller.abort();
  }, [loadProjects]);

  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  const content = (
    <div data-testid="admin-projects-console" className="space-y-5">
      <AdminPropertySubnav active="projects" />

      {error ? (
        <AdminErrorState
          title="Could not load projects"
          message={error}
          onRetry={() => void loadProjects()}
        />
      ) : null}

      <section
        aria-label="Project directory overview"
        className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setStatus("ALL")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Total Projects"
            value={totalAll.toLocaleString("en-IN")}
            supportingText="All non-deleted projects"
            icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
            className={
              status === "ALL" ? "border-burgundy-300 ring-1 ring-burgundy-700/15" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatus(status === "ACTIVE" ? "ALL" : "ACTIVE")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Published Live"
            value={(statusCounts.ACTIVE ?? 0).toLocaleString("en-IN")}
            supportingText="Visible on /projects"
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            className={
              status === "ACTIVE" ? "border-emerald-400 ring-1 ring-emerald-600/20" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatus(status === "UPCOMING" ? "ALL" : "UPCOMING")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Upcoming Launches"
            value={(statusCounts.UPCOMING ?? 0).toLocaleString("en-IN")}
            supportingText="Approved upcoming projects"
            icon={<Layers className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
            className={
              status === "UPCOMING" ? "border-slate-blue-400 ring-1 ring-slate-blue-700/20" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatus(status === "DRAFT" ? "ALL" : "DRAFT")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Drafts"
            value={(statusCounts.DRAFT ?? 0).toLocaleString("en-IN")}
            supportingText="Private unpublished drafts"
            icon={<FileEdit className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
            className={
              status === "DRAFT" ? "border-amber-400 ring-1 ring-amber-600/20" : undefined
            }
          />
        </button>
      </section>

      <AdminDataTableToolbar
        searchValue={q}
        onSearchChange={setQ}
        onSearchSubmit={() => setDebouncedQ(q.trim())}
        searchPlaceholder="Search project name, slug, developer, or RERA registration..."
        searchLabel="Search projects"
        hasActiveFilters={Boolean(q || status !== "ALL" || projectType !== "ALL")}
        onClearFilters={() => {
          setQ("");
          setDebouncedQ("");
          setStatus("ALL");
          setProjectType("ALL");
        }}
        resultSummary={`${totalCount} matching`}
        filters={
          <>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter project status" className="h-9 w-[150px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Published Live</SelectItem>
                <SelectItem value="UPCOMING">Upcoming</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>

            <Select value={projectType} onValueChange={setProjectType}>
              <SelectTrigger aria-label="Filter project type" className="h-9 w-[180px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Project Types</SelectItem>
                <SelectItem value="RESIDENTIAL_APARTMENT">Residential Apartment</SelectItem>
                <SelectItem value="VILLA_COMMUNITY">Villa Community</SelectItem>
                <SelectItem value="PLOTTED_DEVELOPMENT">Plotted Development</SelectItem>
                <SelectItem value="MIXED_USE">Mixed-Use</SelectItem>
                <SelectItem value="COMMERCIAL_OFFICE">Commercial Office</SelectItem>
                <SelectItem value="RETAIL_DEVELOPMENT">Retail Development</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      {loading ? (
        <AdminTableSkeleton rows={5} columns={6} label="Loading projects..." />
      ) : items.length === 0 ? (
        <AdminEmptyState
          icon={Building2}
          title="No projects match the current filters"
          description="Create a new project draft to configure towers, unit configurations, RERA details, and floor plans."
          primaryAction={{ label: "Add Project", href: "/admin/projects/new" }}
        />
      ) : (
        <Card className="overflow-hidden border-p25-neutral-200 bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[880px] border-collapse text-left text-sm">
              <thead className="border-b border-p25-neutral-200 bg-ivory-50/80 text-[11px] uppercase tracking-wider text-slate-blue-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Project &amp; Developer</th>
                  <th className="px-4 py-3 font-semibold">Location &amp; Type</th>
                  <th className="px-4 py-3 font-semibold">Structure</th>
                  <th className="px-4 py-3 font-semibold">Price Range</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                {items.map((p) => (
                  <tr role="row" key={p.id} className="transition-colors hover:bg-ivory-50/60">
                    <td role="cell" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setDrawerProject(p)}
                        className="text-left font-semibold text-p25-neutral-900 transition-colors hover:text-burgundy-700"
                      >
                        {p.name}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-blue-700">
                        <span>By {p.developerName}</span>
                        {p.developerStatus ? (
                          <AdminFamilyStatusBadge
                            status={p.developerStatus}
                            family="verification"
                            className="px-1.5 py-0 text-[9.5px]"
                          />
                        ) : null}
                      </div>
                      {p.reraRegistrationNo ? (
                        <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10.5px] text-emerald-800">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          <span>RERA: {p.reraRegistrationNo}</span>
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[10.5px] text-slate-blue-600">
                          RERA not supplied
                        </p>
                      )}
                    </td>
                    <td role="cell" data-label="Location & Type" className="px-4 py-3 text-xs">
                      <p className="font-semibold text-p25-neutral-900">
                        {p.locality}, {p.city}
                      </p>
                      <p className="mt-0.5 text-slate-blue-700">
                        {formatCodeWords(p.projectType)} · {formatCodeWords(p.possessionStatus)}
                      </p>
                    </td>
                    <td role="cell" data-label="Structure" className="px-4 py-3 text-xs text-slate-blue-700 tabular-nums">
                      {p.phasesCount} phases · {p.towersCount} towers · {p.configurationsCount} configs
                    </td>
                    <td role="cell" data-label="Price Range" className="whitespace-nowrap px-4 py-3 text-xs font-bold text-p25-neutral-900 tabular-nums">
                      {formatProjectPriceRange(p.priceRangeMin, p.priceRangeMax)}
                    </td>
                    <td role="cell" data-label="Status" className="px-4 py-3">
                      <AdminFamilyStatusBadge status={p.status} family="project" />
                    </td>
                    <td role="cell" className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex flex-nowrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setDrawerProject(p)}
                          className="h-8 gap-1 px-2.5 text-xs"
                        >
                          <Eye className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                          <span>Inspect</span>
                        </Button>
                        <Button asChild size="sm" variant="ghost" className="h-8 px-2 text-xs">
                          <Link href={`/admin/projects/${p.id}/preview`}>Preview</Link>
                        </Button>
                        <Button
                          asChild
                          size="sm"
                          className="h-8 gap-1 bg-burgundy-700 px-2.5 text-xs text-white hover:bg-burgundy-800"
                        >
                          <Link href={`/admin/projects/${p.id}/edit`}>
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Project Quick-View Slide Drawer */}
      <AdminSlideDrawer
        open={Boolean(drawerProject)}
        onClose={() => setDrawerProject(null)}
        title={drawerProject?.name ?? "Project Details"}
        subtitle={
          drawerProject
            ? `${drawerProject.locality}, ${drawerProject.city} · Slug /${drawerProject.slug}`
            : undefined
        }
        badge={
          drawerProject ? (
            <AdminFamilyStatusBadge status={drawerProject.status} family="project" />
          ) : null
        }
        testId="project-quick-view-drawer"
        footer={
          drawerProject ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/projects/${drawerProject.id}/preview`}>Open Preview</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="bg-burgundy-700 text-white hover:bg-burgundy-800"
              >
                <Link href={`/admin/projects/${drawerProject.id}/edit`}>Open Project Editor</Link>
              </Button>
            </div>
          ) : null
        }
      >
        {drawerProject ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Phases
                </p>
                <p className="mt-1 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                  {drawerProject.phasesCount}
                </p>
              </div>
              <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Towers
                </p>
                <p className="mt-1 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                  {drawerProject.towersCount}
                </p>
              </div>
              <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Configs
                </p>
                <p className="mt-1 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                  {drawerProject.configurationsCount}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-p25-neutral-200 bg-surface p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-burgundy-700">
                Developer &amp; Location
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">Developer Organization</span>
                <span className="font-semibold text-p25-neutral-900">
                  {drawerProject.developerName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">Developer Verification</span>
                <AdminFamilyStatusBadge
                  status={drawerProject.developerStatus}
                  family="verification"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">Location</span>
                <span className="inline-flex items-center gap-1 font-semibold text-p25-neutral-900">
                  <MapPin className="h-3 w-3 text-burgundy-700" aria-hidden="true" />
                  <span>
                    {drawerProject.locality}, {drawerProject.city}, {drawerProject.state}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">Price Range</span>
                <span className="font-bold text-p25-neutral-900">
                  {formatProjectPriceRange(
                    drawerProject.priceRangeMin,
                    drawerProject.priceRangeMax
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">Possession Stage</span>
                <span className="font-semibold text-p25-neutral-900">
                  {formatCodeWords(drawerProject.possessionStatus)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-blue-700">RERA Identifier</span>
                <span className="font-mono font-semibold text-p25-neutral-900">
                  {drawerProject.reraRegistrationNo ?? "Not supplied"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-p25-neutral-200 pt-2">
                <span className="text-slate-blue-700">Last Updated</span>
                <span className="text-p25-neutral-900">
                  {formatAdminShortDate(drawerProject.updatedAt)} · v{drawerProject.version}
                </span>
              </div>
            </div>

            <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/60 p-3 text-[11px] leading-relaxed text-slate-blue-700">
              Submitted RERA identifiers and construction stages reflect recorded developer entries. Regulatory status should be independently checked on the respective state RERA portal before publishing.
            </p>
          </div>
        ) : null}
      </AdminSlideDrawer>
    </div>
  );

  if (skipShell) {
    return content;
  }

  return (
    <AdminShell
      title="Real Estate Projects"
      eyebrow="Project Management"
      description="Projects with their builder, RERA, towers, units, floor plans and brochures."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/developers">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Developers</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <Link href="/admin/projects/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Project</span>
            </Link>
          </Button>
        </div>
      }
    >
      {content}
    </AdminShell>
  );
}
