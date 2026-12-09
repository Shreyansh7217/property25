"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Eye,
  FileEdit,
  Layers,
  Pencil,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminKpiCard,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import { Badge } from "@/components/ui/badge";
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

interface ProjectRowItem {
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

export function AdminProjectsConsole() {
  const [items, setItems] = React.useState<ProjectRowItem[]>([]);
  const [statusCounts, setStatusCounts] = React.useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = React.useState(0);
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [projectType, setProjectType] = React.useState("ALL");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadProjects = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ status, projectType });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/projects?${params.toString()}`, {
        cache: "no-store",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not load projects.");
      setItems(body.items ?? []);
      setTotalCount(body.totalCount ?? 0);
      setStatusCounts(body.statusCounts ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [q, status, projectType]);

  React.useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <AdminShell
      title="Projects"
      eyebrow="Project Management"
      description="Create and govern real estate projects, developers, phases, towers, unit configurations, RERA records, floor plans, and brochures."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/developers">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Developers</span>
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href="/admin/projects/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Project</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {error ? (
          <AdminErrorState
            title="Could not load projects"
            message={error}
            onRetry={() => void loadProjects()}
          />
        ) : null}

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <AdminKpiCard
            label="Total Projects"
            value={totalAll.toLocaleString("en-IN")}
            detail="All non-deleted projects"
            icon={Building2}
            active={status === "ALL"}
            onClick={() => setStatus("ALL")}
          />
          <AdminKpiCard
            label="Published Live"
            value={(statusCounts.ACTIVE ?? 0).toLocaleString("en-IN")}
            detail="Visible on /projects"
            icon={CheckCircle2}
            tone="success"
            active={status === "ACTIVE"}
            onClick={() => setStatus("ACTIVE")}
          />
          <AdminKpiCard
            label="Upcoming"
            value={(statusCounts.UPCOMING ?? 0).toLocaleString("en-IN")}
            detail="Approved upcoming launches"
            icon={Layers}
            active={status === "UPCOMING"}
            onClick={() => setStatus("UPCOMING")}
          />
          <AdminKpiCard
            label="Drafts"
            value={(statusCounts.DRAFT ?? 0).toLocaleString("en-IN")}
            detail="Private unpublished drafts"
            icon={FileEdit}
            active={status === "DRAFT"}
            onClick={() => setStatus("DRAFT")}
          />
        </div>

        <AdminDataTableToolbar
          searchValue={q}
          onSearchChange={setQ}
          onSearchSubmit={() => void loadProjects()}
          searchPlaceholder="Search project name, slug, or RERA registration..."
          searchLabel="Search projects"
          hasActiveFilters={Boolean(q || status !== "ALL" || projectType !== "ALL")}
          onClearFilters={() => {
            setQ("");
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
          <Card className="overflow-hidden border-border bg-surface shadow-subtle">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Project &amp; Developer</th>
                    <th className="px-4 py-3 font-semibold">Location &amp; Type</th>
                    <th className="px-4 py-3 font-semibold">Structure</th>
                    <th className="px-4 py-3 font-semibold">Price Range</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((p) => (
                    <tr key={p.id} className="hover:bg-section/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-primary">{p.name}</p>
                        <p className="text-xs text-muted-foreground">By {p.developerName}</p>
                        {p.reraRegistrationNo ? (
                          <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-emerald-800">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            {p.reraRegistrationNo}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-primary">
                          {p.locality}, {p.city}
                        </p>
                        <p className="text-muted-foreground">
                          {p.projectType.replaceAll("_", " ")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {p.phasesCount} phases · {p.towersCount} towers · {p.configurationsCount} configs
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-primary">
                        {p.priceRangeMin && p.priceRangeMax
                          ? `${formatIndianPrice(p.priceRangeMin).compactFormatted} – ${formatIndianPrice(p.priceRangeMax).compactFormatted}`
                          : p.priceRangeMin
                            ? `From ${formatIndianPrice(p.priceRangeMin).compactFormatted}`
                            : "Price on Request"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={p.status === "ACTIVE" ? "success" : "outline"}
                          className="text-[11px]"
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
                            <Link href={`/admin/projects/${p.id}/preview`}>
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>Preview</span>
                            </Link>
                          </Button>
                          <Button asChild size="sm" variant="accent" className="h-8 gap-1 text-xs">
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
      </div>
    </AdminShell>
  );
}
