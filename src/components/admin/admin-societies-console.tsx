"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Eye,
  FileEdit,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { AdminSocietyDto } from "@/modules/societies/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCodeWords } from "@/lib/property/listing-words";

export function AdminSocietiesConsole({
  initialItems,
  initialTotalCount,
  statusCounts,
}: {
  initialItems: AdminSocietyDto[];
  initialTotalCount: number;
  statusCounts: Record<string, number>;
}) {
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.cityName.toLowerCase().includes(q) ||
        item.localityName.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [initialItems, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-accent/30 bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Total Societies
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-primary">
            {initialTotalCount}
          </p>
          <p className="text-[11px] text-muted-foreground">Canonical community records</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Published Active
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {statusCounts.ACTIVE ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">Visible when directory enabled</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Private Drafts
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700">
            {statusCounts.DRAFT ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">Awaiting verification &amp; review</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Archived
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-600">
            {statusCounts.ARCHIVED ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">Unpublished historical records</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search society name, locality, city, or slug..."
              className="h-9 w-full rounded-lg border border-border bg-section/50 pl-9 pr-3 text-xs text-primary focus:border-accent focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter societies by publication status"
            className="h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Published Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <Button asChild size="sm" variant="accent" className="gap-1.5">
          <Link href="/admin/societies/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Housing Society</span>
          </Link>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Building2 className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-bold text-primary">
            No Housing Societies Recorded Yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            Add a society with its city, locality, amenities and linked projects.
          </p>
          <div className="mt-4">
            <Button asChild size="sm" variant="accent">
              <Link href="/admin/societies/new">Create First Draft Society</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-subtle">
          <table role="table" className="p25-card-table min-w-full divide-y divide-border text-left text-xs">
            <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold text-primary">Society &amp; Type</th>
                <th className="px-4 py-3 font-semibold text-primary">Location</th>
                <th className="px-4 py-3 font-semibold text-primary">Inventory</th>
                <th className="px-4 py-3 font-semibold text-primary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-primary">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-border/70">
              {filtered.map((item) => (
                <tr role="row" key={item.id} className="hover:bg-section/40">
                  <td role="cell" className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-primary">{item.name}</span>
                      {item.isVerified ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      ) : null}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {formatCodeWords(item.communityType)} · /{item.slug}
                    </p>
                  </td>
                  <td role="cell" data-label="Location" className="px-4 py-3 text-primary">
                    <p className="font-medium">
                      {item.localityName}, {item.cityName}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.stateName}
                      {item.pincode ? ` · ${item.pincode}` : ""}
                    </p>
                  </td>
                  <td role="cell" data-label="Inventory" className="px-4 py-3 text-primary">
                    <span className="font-semibold">{item.activePropertyCount} active</span>
                    <span className="text-muted-foreground">
                      {" "}
                      / {item.totalLinkedPropertyCount} linked
                    </span>
                  </td>
                  <td role="cell" data-label="Status" className="px-4 py-3">
                    <Badge
                      variant={item.status === "ACTIVE" ? "success" : "outline"}
                      className="text-[10px]"
                    >
                      {item.status === "ACTIVE" ? (
                        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {item.status}
                    </Badge>
                  </td>
                  <td role="cell" className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button asChild size="sm" variant="outline" className="h-7 gap-1 px-2 text-[11px]">
                        <Link href={`/admin/societies/${item.id}/preview`}>
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          <span>Preview</span>
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="accent" className="h-7 gap-1 px-2 text-[11px]">
                        <Link href={`/admin/societies/${item.id}/edit`}>
                          <FileEdit className="h-3 w-3" aria-hidden="true" />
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
      )}
    </div>
  );
}
