"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Pencil,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import {
  AdminFamilyStatusBadge,
  AdminMetricCard,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminPeopleSubnav } from "@/components/admin/people-management-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import type { AdminDeveloperDto } from "@/modules/projects/admin-service";

interface DeveloperFormState {
  id: string | null;
  version: number;
  name: string;
  legalName: string;
  slug: string;
  description: string;
  logoUrl: string;
  coverImageUrl: string;
  websiteUrl: string;
  contactEmail: string;
  contactPhone: string;
  reraRegistrationNo: string;
  headquartersCity: string;
  address: string;
  establishedYear: string;
  operatingCitiesCsv: string;
  aliasesCsv: string;
  status: "PENDING_VERIFICATION" | "VERIFIED" | "SUSPENDED" | "REJECTED";
  confirmDistinctFromSimilar: boolean;
}

const EMPTY_FORM: DeveloperFormState = {
  id: null,
  version: 1,
  name: "",
  legalName: "",
  slug: "",
  description: "",
  logoUrl: "",
  coverImageUrl: "",
  websiteUrl: "",
  contactEmail: "",
  contactPhone: "",
  reraRegistrationNo: "",
  headquartersCity: "",
  address: "",
  establishedYear: "",
  operatingCitiesCsv: "",
  aliasesCsv: "",
  status: "PENDING_VERIFICATION",
  confirmDistinctFromSimilar: false,
};

export function AdminDevelopersConsole({
  initialItems,
  skipShell = false,
}: {
  initialItems?: AdminDeveloperDto[];
  skipShell?: boolean;
} = {}) {
  const [items, setItems] = React.useState<AdminDeveloperDto[]>(initialItems ?? []);
  const [totalCount, setTotalCount] = React.useState(initialItems?.length ?? 0);
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [loading, setLoading] = React.useState(!initialItems);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<DeveloperFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState("");

  const loadDevelopers = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ status });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/developers?${params.toString()}`, {
        cache: "no-store",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not load developers.");
      setItems(body.items ?? []);
      setTotalCount(body.totalCount ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load developers.");
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  const skipFirstRef = React.useRef(Boolean(initialItems));

  React.useEffect(() => {
    if (skipFirstRef.current) {
      skipFirstRef.current = false;
      return;
    }
    void loadDevelopers();
  }, [loadDevelopers]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (dev: AdminDeveloperDto) => {
    setForm({
      id: dev.id,
      version: dev.version,
      name: dev.name,
      legalName: dev.legalName ?? "",
      slug: dev.slug,
      description: dev.description ?? "",
      logoUrl: dev.logoUrl ?? "",
      coverImageUrl: dev.coverImageUrl ?? "",
      websiteUrl: dev.websiteUrl ?? "",
      contactEmail: dev.contactEmail ?? "",
      contactPhone: dev.contactPhone ?? "",
      reraRegistrationNo: dev.reraRegistrationNo ?? "",
      headquartersCity: dev.headquartersCity ?? "",
      address: dev.address ?? "",
      establishedYear: dev.establishedYear ? String(dev.establishedYear) : "",
      operatingCitiesCsv: dev.operatingCities.join(", "),
      aliasesCsv: dev.aliases.join(", "),
      status: (dev.status as DeveloperFormState["status"]) || "PENDING_VERIFICATION",
      confirmDistinctFromSimilar: false,
    });
    setFormError("");
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        legalName: form.legalName.trim() || null,
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        coverImageUrl: form.coverImageUrl.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        reraRegistrationNo: form.reraRegistrationNo.trim() || null,
        headquartersCity: form.headquartersCity.trim() || null,
        address: form.address.trim() || null,
        establishedYear: form.establishedYear.trim()
          ? Number(form.establishedYear.trim())
          : null,
        operatingCities: form.operatingCitiesCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        aliases: form.aliasesCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        status: form.status,
        ...(form.id
          ? { expectedVersion: form.version }
          : { confirmDistinctFromSimilar: form.confirmDistinctFromSimilar }),
      };

      const url = form.id
        ? `/api/admin/developers/${encodeURIComponent(form.id)}`
        : "/api/admin/developers";
      const res = await fetch(url, {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save developer.");

      setDialogOpen(false);
      setNotice(
        form.id
          ? `Updated developer profile "${form.name}".`
          : `Created developer profile "${form.name}".`
      );
      await loadDevelopers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save developer.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (dev: AdminDeveloperDto) => {
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/developers/${encodeURIComponent(dev.id)}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not archive developer.");
      setNotice(`Archived developer "${dev.name}".`);
      await loadDevelopers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed.");
    }
  };

  const verifiedCount = items.filter((d) => d.status === "VERIFIED").length;
  const totalPublishedProjects = items.reduce((s, d) => s + d.publishedProjectsCount, 0);

  const bodyContent = (
    <>
      <div className="space-y-5">
        <AdminPeopleSubnav active="builders" />
        {error ? (
          <AdminErrorState
            title="Developer operation failed"
            message={error}
            onRetry={() => void loadDevelopers()}
          />
        ) : null}

        {notice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <AdminMetricCard
            label="Total Developers"
            value={totalCount.toLocaleString("en-IN")}
            supportingText="Registered developer organizations"
            icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
          />
          <AdminMetricCard
            label="Verified Developers"
            value={verifiedCount.toLocaleString("en-IN")}
            supportingText="Eligible for public project pages"
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
          <AdminMetricCard
            label="Published Projects"
            value={totalPublishedProjects.toLocaleString("en-IN")}
            supportingText="From current records"
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
          />
        </div>

        <AdminDataTableToolbar
          searchValue={q}
          onSearchChange={setQ}
          onSearchSubmit={() => void loadDevelopers()}
          searchPlaceholder="Search display name, legal name, city, RERA..."
          searchLabel="Search developer profiles"
          hasActiveFilters={Boolean(q || status !== "ALL")}
          onClearFilters={() => {
            setQ("");
            setStatus("ALL");
          }}
          resultSummary={`${totalCount} developer${totalCount === 1 ? "" : "s"}`}
          filters={
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter developer verification status" className="h-9 w-[180px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="PENDING_VERIFICATION">Pending Verification</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          }
        />

        {loading ? (
          <AdminTableSkeleton rows={5} columns={5} label="Loading developers..." />
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={Building2}
            title="No developer profiles found"
            description="Create a verified developer organization before creating and publishing projects."
            primaryAction={{ label: "Add Developer", onClick: openCreate }}
          />
        ) : (
          <Card className="overflow-hidden border-border bg-surface shadow-subtle">
            <div className="overflow-x-auto">
              <table role="table" className="p25-card-table w-full min-w-[780px] border-collapse text-left text-sm">
                <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Developer</th>
                    <th className="px-4 py-3 font-semibold">HQ &amp; Cities</th>
                    <th className="px-4 py-3 font-semibold">Projects</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-border">
                  {items.map((dev) => (
                    <tr role="row" key={dev.id} className="hover:bg-section/40">
                      <td role="cell" className="px-4 py-3">
                        <p className="font-semibold text-p25-neutral-900">{dev.name}</p>
                        {dev.legalName && dev.legalName !== dev.name ? (
                          <p className="text-xs text-slate-blue-700">Legal: {dev.legalName}</p>
                        ) : null}
                        <p className="font-mono text-[11px] text-slate-blue-600">
                          /{dev.slug}
                          {dev.reraRegistrationNo ? ` · RERA: ${dev.reraRegistrationNo}` : ""}
                        </p>
                      </td>
                      <td role="cell" data-label="HQ & Cities" className="px-4 py-3 text-xs text-slate-blue-700">
                        <p className="font-medium text-p25-neutral-900">{dev.headquartersCity || "—"}</p>
                        {dev.operatingCities.length > 0 ? (
                          <p className="text-slate-blue-700">
                            {dev.operatingCities.slice(0, 4).join(", ")}
                          </p>
                        ) : null}
                      </td>
                      <td role="cell" data-label="Projects" className="px-4 py-3 text-xs">
                        <p className="font-semibold text-p25-neutral-900 tabular-nums">
                          {dev.publishedProjectsCount} published / {dev.totalProjectsCount} total
                        </p>
                      </td>
                      <td role="cell" data-label="Status" className="px-4 py-3">
                        <AdminFamilyStatusBadge status={dev.status} family="verification" />
                      </td>
                      <td role="cell" className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {dev.status === "VERIFIED" && dev.publishedProjectsCount > 0 ? (
                            <Button asChild size="sm" variant="ghost" className="h-8 text-xs">
                              <Link href={`/developers/${dev.slug}`}>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(dev)}
                            className="h-8 gap-1 text-xs"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleArchive(dev)}
                            disabled={dev.totalProjectsCount > 0}
                            title={
                              dev.totalProjectsCount > 0
                                ? "Cannot archive while projects reference this developer"
                                : "Archive developer"
                            }
                            className="h-8 text-xs"
                          >
                            <Archive className="h-3 w-3" aria-hidden="true" />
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Edit Developer Organization" : "Create Developer Organization"}
            </DialogTitle>
            <DialogDescription>
              Distinguish legal registered company name from public display brand. Never enter
              fabricated history or unverified project counts.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-3.5 text-xs">
            {formError ? (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
                {formError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-public-display-name" className="font-semibold text-primary">Public Display Name *</label>
                <Input id="admin-developers-console-public-display-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Skyline Developers"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-registered-legal-name" className="font-semibold text-primary">Registered Legal Name</label>
                <Input id="admin-developers-console-registered-legal-name"
                  value={form.legalName}
                  onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                  placeholder="e.g. Skyline Infrastructure Pvt. Ltd."
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-approved-url-slug" className="font-semibold text-primary">Approved URL Slug</label>
                <Input id="admin-developers-console-approved-url-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated-from-name"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-primary">Verification Status</label>
                <Select
                  value={form.status}
                  onValueChange={(v) =>
                    setForm({ ...form, status: v as DeveloperFormState["status"] })
                  }
                >
                  <SelectTrigger aria-label="Verification Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING_VERIFICATION">Pending Verification</SelectItem>
                    <SelectItem value="VERIFIED">Verified</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-headquarters-city" className="font-semibold text-primary">Headquarters City</label>
                <Input id="admin-developers-console-headquarters-city"
                  value={form.headquartersCity}
                  onChange={(e) => setForm({ ...form, headquartersCity: e.target.value })}
                  placeholder="e.g. Bengaluru"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-established-year-verified" className="font-semibold text-primary">Established Year (Verified)</label>
                <Input id="admin-developers-console-established-year-verified"
                  type="number"
                  value={form.establishedYear}
                  onChange={(e) => setForm({ ...form, establishedYear: e.target.value })}
                  placeholder="e.g. 2011"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-official-website-https" className="font-semibold text-primary">Official Website (HTTPS)</label>
                <Input id="admin-developers-console-official-website-https"
                  value={form.websiteUrl}
                  onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                  placeholder="https://example.in"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-developer-rera-reference" className="font-semibold text-primary">Developer RERA Reference</label>
                <Input id="admin-developers-console-developer-rera-reference"
                  value={form.reraRegistrationNo}
                  onChange={(e) => setForm({ ...form, reraRegistrationNo: e.target.value })}
                  placeholder="Optional RERA promoter reference"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-logo-url-https-or-uploads" className="font-semibold text-primary">Logo URL (HTTPS or /uploads/)</label>
                <Input id="admin-developers-console-logo-url-https-or-uploads"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-developers-console-operating-cities-comma-separated" className="font-semibold text-primary">Operating Cities (comma separated)</label>
                <Input id="admin-developers-console-operating-cities-comma-separated"
                  value={form.operatingCitiesCsv}
                  onChange={(e) => setForm({ ...form, operatingCitiesCsv: e.target.value })}
                  placeholder="Bengaluru, Pune, Hyderabad"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-developers-console-description" className="font-semibold text-primary">Description</label>
              <textarea id="admin-developers-console-description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-surface p-2.5 text-xs focus:border-accent focus:outline-none"
                placeholder="Factual company profile..."
              />
            </div>

            {!form.id ? (
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={form.confirmDistinctFromSimilar}
                  onChange={(e) =>
                    setForm({ ...form, confirmDistinctFromSimilar: e.target.checked })
                  }
                />
                <span>Confirm this is a distinct legal entity if a similar developer name exists.</span>
              </label>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-burgundy-700 text-white hover:bg-burgundy-800"
              >
                {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                <span>{form.id ? "Save Changes" : "Create Developer"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );

  if (skipShell) {
    return bodyContent;
  }

  return (
    <AdminShell
      title="Builders & Developers"
      eyebrow="User Management"
      description="Builder companies with their RERA numbers, legal details and projects."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/projects">
              <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Projects</span>
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Add Developer</span>
          </Button>
        </div>
      }
    >
      {bodyContent}
    </AdminShell>
  );
}
