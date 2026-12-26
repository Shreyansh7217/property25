"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock3,
  Edit3,
  ExternalLink,
  Eye,
  LayoutGrid,
  Loader2,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  Search,
  Send,
  Table2,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

export interface SellerPropertiesManagerProps {
  role: "OWNER" | "BROKER" | "BUILDER";
  initialData: {
    items: ManagedPropertyRowDto[];
    totalCount: number;
    statusCounts: Record<string, number>;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  isVerificationPending?: boolean;
  hasAgency?: boolean;
  agencyAgents?: Array<{ userId: string; fullName: string }>;
}

const ROLE_HEADERS: Record<
  SellerPropertiesManagerProps["role"],
  { title: string; subtitle: string }
> = {
  OWNER: {
    title: "My Property Listings",
    subtitle:
      "Create drafts, track moderation status, upload property media, pause active listings, and mark units sold or rented.",
  },
  BROKER: {
    title: "Agency & Channel Partner Inventory",
    subtitle:
      "Manage your personal and authorized agency property inventory with status tracking and moderation workflows.",
  },
  BUILDER: {
    title: "Developer Unit & Property Inventory",
    subtitle:
      "Manage ready and launch residential, plot, or commercial listings under your verified developer entity.",
  },
};

export function SellerPropertiesManager({
  role,
  initialData,
  isVerificationPending = false,
  hasAgency = false,
  agencyAgents = [],
}: SellerPropertiesManagerProps) {
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [category, setCategory] = React.useState("ALL");
  const [scope, setScope] = React.useState("all");
  const [assignedToUserId, setAssignedToUserId] = React.useState("ALL");
  const [city, setCity] = React.useState("");
  const [sort, setSort] = React.useState("updated_desc");
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [page, setPage] = React.useState(initialData.page);
  const [loading, setLoading] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchInventory = React.useCallback(
    async (
      nextPage = page,
      overrides?: {
        status?: string;
        category?: string;
        sort?: string;
        scope?: string;
        assignedToUserId?: string;
      }
    ) => {
      const targetStatus = overrides?.status ?? status;
      const targetCategory = overrides?.category ?? category;
      const targetSort = overrides?.sort ?? sort;
      const targetScope = overrides?.scope ?? scope;
      const targetAssigned = overrides?.assignedToUserId ?? assignedToUserId;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (targetStatus !== "ALL") params.set("status", targetStatus);
        if (targetCategory !== "ALL") params.set("category", targetCategory);
        if (role === "BROKER" && targetScope) params.set("scope", targetScope);
        if (role === "BROKER" && targetAssigned !== "ALL") {
          params.set("assignedToUserId", targetAssigned);
        }
        if (city.trim()) params.set("city", city.trim());
        if (targetSort) params.set("sort", targetSort);
        params.set("page", String(nextPage));
        params.set("pageSize", "12");

        const res = await fetch(`/api/account/properties?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const body = await res.json();
        setData(body);
        setPage(body.page);
      } finally {
        setLoading(false);
      }
    },
    [q, status, category, scope, assignedToUserId, city, sort, page, role]
  );

  async function runStatusAction(
    item: ManagedPropertyRowDto,
    action:
      | "SUBMIT"
      | "RESUBMIT"
      | "PAUSE"
      | "RESUME"
      | "MARK_SOLD"
      | "MARK_RENTED"
      | "REOPEN_DRAFT"
      | "ARCHIVE"
  ) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/account/properties/${encodeURIComponent(item.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            expectedVersion: item.version,
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update listing status.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Updated "${item.title}" to ${String(body.status).replaceAll("_", " ")}.`,
      });
      await fetchInventory(page);
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating listing status.",
      });
    } finally {
      setBusyId(null);
    }
  }

  const counts = data.statusCounts;
  const totalAll = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const soldOrRented = (counts.SOLD ?? 0) + (counts.RENTED ?? 0);
  const headerCopy = ROLE_HEADERS[role];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-foreground">
            {headerCopy.title}
          </h1>
          <p className="text-sm text-muted-foreground">{headerCopy.subtitle}</p>
        </div>

        <Button
          asChild
          variant="accent"
          size="lg"
          disabled={isVerificationPending}
          className="shrink-0 gap-2 font-semibold"
        >
          <Link href="/post-property">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Post New Property</span>
          </Link>
        </Button>
      </div>

      {isVerificationPending ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <div>
              <p className="font-semibold text-foreground">
                Professional Business Verification Pending
              </p>
              <p className="text-xs text-muted-foreground">
                Broker and Builder capabilities unlock once an administrator verifies your submitted agency or company credentials.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/profile">Review Business Profile</Link>
          </Button>
        </div>
      ) : null}

      {/* Real Database Summary Counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Total", value: totalAll },
          { label: "Drafts", value: counts.DRAFT ?? 0 },
          {
            label: "Under Review",
            value:
              (counts.PENDING_MODERATION ?? 0) + (counts.CHANGES_REQUESTED ?? 0),
          },
          { label: "Published Live", value: counts.ACTIVE ?? 0 },
          { label: "Paused", value: counts.PAUSED ?? 0 },
          { label: "Sold / Rented", value: soldOrRented },
        ].map((metric) => (
          <Card key={metric.label} className="border-border bg-surface shadow-subtle">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {metric.label}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {metric.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters + Sort + View Mode */}
      <Card className="border-border bg-surface shadow-subtle">
        <CardContent className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by title or Ref (BHM-...)..."
                className="pl-9"
              />
            </div>

            <Select
              value={status}
              onValueChange={(nextVal) => {
                setStatus(nextVal);
                void fetchInventory(1, { status: nextVal });
              }}
            >
              <SelectTrigger aria-label="Filter by status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING_MODERATION">Under Review</SelectItem>
                <SelectItem value="CHANGES_REQUESTED">Changes Requested</SelectItem>
                <SelectItem value="ACTIVE">Published</SelectItem>
                <SelectItem value="PAUSED">Paused</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="SOLD">Sold</SelectItem>
                <SelectItem value="RENTED">Rented</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={category}
              onValueChange={(nextVal) => {
                setCategory(nextVal);
                void fetchInventory(1, { category: nextVal });
              }}
            >
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                <SelectItem value="RESIDENTIAL">Residential</SelectItem>
                <SelectItem value="COMMERCIAL">Commercial</SelectItem>
                <SelectItem value="PLOT_LAND">Land / Plots</SelectItem>
                <SelectItem value="PG_COLIVING">PG / Co-living</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(nextVal) => {
                setSort(nextVal);
                void fetchInventory(1, { sort: nextVal });
              }}
            >
              <SelectTrigger aria-label="Sort properties">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated_desc">Recently Updated</SelectItem>
                <SelectItem value="views_desc">Most Viewed</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City..."
              />
              <Button
                type="button"
                variant="default"
                disabled={loading}
                onClick={() => void fetchInventory(1)}
                className="shrink-0"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
              </Button>
            </div>
          </div>

          {role === "BROKER" && (hasAgency || agencyAgents.length > 0) ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Brokerage scope">
                {[
                  { key: "all", label: "All Scope" },
                  { key: "mine", label: "My Listings" },
                  { key: "assigned", label: "Assigned to Me" },
                  ...(hasAgency ? [{ key: "agency", label: "Agency Inventory" }] : []),
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setScope(s.key);
                      void fetchInventory(1, { scope: s.key });
                    }}
                    className={
                      scope === s.key
                        ? "rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                        : "rounded-lg border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
                    }
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {agencyAgents.length > 0 ? (
                <select
                  aria-label="Filter by assigned agent"
                  value={assignedToUserId}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setAssignedToUserId(nextVal);
                    void fetchInventory(1, { assignedToUserId: nextVal });
                  }}
                  className="h-8 rounded-lg border border-input bg-surface px-2.5 text-xs text-foreground outline-none focus:border-accent"
                >
                  <option value="ALL">All Agents</option>
                  {agencyAgents.map((agent) => (
                    <option key={agent.userId} value={agent.userId}>
                      Assigned: {agent.fullName}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Quick status tabs">
              {[
                { key: "ALL", label: `All (${totalAll})` },
                { key: "ACTIVE", label: `Published (${counts.ACTIVE ?? 0})` },
                { key: "PENDING_MODERATION", label: `Pending (${counts.PENDING_MODERATION ?? 0})` },
                { key: "DRAFT", label: `Drafts (${counts.DRAFT ?? 0})` },
                { key: "CHANGES_REQUESTED", label: `Action Needed (${counts.CHANGES_REQUESTED ?? 0})` },
                { key: "PAUSED", label: `Paused (${counts.PAUSED ?? 0})` },
                { key: "SOLD", label: `Sold (${counts.SOLD ?? 0})` },
                { key: "RENTED", label: `Rented (${counts.RENTED ?? 0})` },
              ].map((tabItem) => {
                const selected = status === tabItem.key;
                return (
                  <button
                    key={tabItem.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setStatus(tabItem.key);
                      void fetchInventory(1, { status: tabItem.key });
                    }}
                    className={
                      selected
                        ? "rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
                        : "rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    }
                  >
                    {tabItem.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                aria-label="Cards view"
                aria-pressed={viewMode === "cards"}
                onClick={() => setViewMode("cards")}
                className={
                  viewMode === "cards"
                    ? "inline-flex items-center gap-1 rounded-md bg-surface px-2.5 py-1 text-xs font-semibold text-foreground shadow-subtle"
                    : "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                aria-label="Table view"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={
                  viewMode === "table"
                    ? "inline-flex items-center gap-1 rounded-md bg-surface px-2.5 py-1 text-xs font-semibold text-foreground shadow-subtle"
                    : "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                }
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm font-medium text-success"
              : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm font-medium text-destructive"
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Inventory Rows */}
      {data.items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No property listings match your workspace filter"
          description="Create your first draft or clear active status/city filters to inspect your portfolio."
          actions={
            <Button asChild variant="accent">
              <Link href="/post-property">Post Your Property</Link>
            </Button>
          }
        />
      ) : viewMode === "table" ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-subtle">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="bg-surface-muted/70 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Engagement</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((item) => {
                const isRental = item.purposeCode === "RENT" || item.purposeCode === "LEASE";
                return (
                  <tr key={item.id} className="transition-colors hover:bg-surface-muted/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.referenceCode} · {item.propertyTypeName} · {item.mediaCount} media
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {item.locality}, {item.city}
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-foreground">
                      {item.price > 0
                        ? `${formatIndianPrice(item.price).compactFormatted}${isRental ? " / mo" : ""}`
                        : "Pending"}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PropertyStatusBadge status={item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now() && ["ACTIVE","PAUSED","UNDER_OFFER"].includes(item.status) ? "EXPIRED" : item.status} />
                        {item.hasPendingRevision ? (
                          <Badge variant="warning" className="text-[10px]">
                            Revision Pending
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      <span>{item.viewsTotal ?? 0} views</span> ·{" "}
                      <span>{item.enquiryCount ?? 0} enquiries</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {role === "OWNER" || role === "BROKER" ? (
                          <Link
                            href={`/dashboard/${role.toLowerCase()}/properties/${item.id}`}
                            className="text-xs font-semibold text-accent hover:underline"
                          >
                            Manage
                          </Link>
                        ) : null}
                        <Link
                          href={`/dashboard/properties/${item.id}/edit`}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Edit
                        </Link>
                        {role === "OWNER" || role === "BROKER" ? (
                          <Link
                            href={`/dashboard/${role.toLowerCase()}/properties/${item.id}/analytics`}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground"
                          >
                            Analytics
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((item) => {
            const isBusy = busyId === item.id;
            const isRental = item.purposeCode === "RENT" || item.purposeCode === "LEASE";
            return (
              <Card
                key={item.id}
                className="overflow-hidden border-border bg-surface shadow-subtle"
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted">
                      {item.coverImageUrl ? (
                        <Image
                          src={item.coverImageUrl}
                          alt={item.title}
                          fill
                          unoptimized
                          sizes="128px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                          No Photo
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <PropertyStatusBadge status={item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now() && ["ACTIVE","PAUSED","UNDER_OFFER"].includes(item.status) ? "EXPIRED" : item.status} />
                        {item.hasPendingRevision ? (
                          <Badge variant="warning" className="gap-1 text-[10px]">
                            <Clock3 className="h-3 w-3" />
                            Revision Pending Review
                          </Badge>
                        ) : null}
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {item.referenceCode}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {item.purposeCode} · {item.propertyTypeName}
                        </Badge>
                        {item.organizationName ? (
                          <Badge variant="outline" className="text-[10px]">
                            Agency: {item.organizationName}
                          </Badge>
                        ) : null}
                        {item.assignedToName ? (
                          <Badge variant="accent" className="text-[10px]">
                            Agent: {item.assignedToName}
                          </Badge>
                        ) : null}
                      </div>

                      <h3 className="truncate font-display text-base font-bold text-foreground">
                        {role === "OWNER" || role === "BROKER" ? (
                          <Link href={`/dashboard/${role.toLowerCase()}/properties/${item.id}`} className="hover:text-accent hover:underline">
                            {item.title}
                          </Link>
                        ) : (
                          item.title
                        )}
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        {item.locality}, {item.city} ·{" "}
                        <strong className="text-foreground">
                          {item.price > 0
                            ? `${formatIndianPrice(item.price).compactFormatted}${
                                isRental ? " / mo" : ""
                              }`
                            : "Price Pending"}
                        </strong>{" "}
                        · {item.mediaCount} media ·{" "}
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {item.viewsTotal ?? 0} views
                        </span>{" "}
                        ·{" "}
                        <span className="inline-flex items-center gap-1">
                          <MessageSquareText className="h-3 w-3" /> {item.enquiryCount ?? 0} enquiries
                        </span>
                      </p>

                      {item.moderationReason &&
                      (item.status === "CHANGES_REQUESTED" ||
                        item.status === "REJECTED") ? (
                        <p className="rounded-md border border-warning/35 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
                          Moderator Note: {item.moderationReason}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Role Action Bar */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 sm:shrink-0 sm:border-t-0 sm:pt-0">
                    {role === "OWNER" || role === "BROKER" ? (
                      <>
                        <Button asChild size="sm" variant="default" className="gap-1">
                          <Link href={`/dashboard/${role.toLowerCase()}/properties/${item.id}`}>
                            <span>Manage</span>
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="gap-1">
                          <Link href={`/dashboard/${role.toLowerCase()}/properties/${item.id}/analytics`}>
                            <BarChart3 className="h-3.5 w-3.5" />
                            <span>Analytics</span>
                          </Link>
                        </Button>
                      </>
                    ) : null}
                    <Button asChild size="sm" variant="outline" className="gap-1">
                      <Link href={`/dashboard/properties/${item.id}/edit`}>
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Link>
                    </Button>

                    <Button asChild size="sm" variant="ghost" className="gap-1">
                      <Link href={`/dashboard/properties/${item.id}/preview`}>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </Link>
                    </Button>

                    {item.expiresAt && <div className="text-xs">Visibility ends {new Date(item.expiresAt).toLocaleString("en-IN")} · <Link className="underline" href={`/dashboard/${role === "OWNER" ? "owner" : "broker"}/listing-checkout?renew=${item.id}`}>Renew for ₹{role === "OWNER" ? "149" : "49"}</Link></div>}
                    {item.status === "ACTIVE" ? (
                      <Button asChild size="sm" variant="ghost" className="gap-1">
                        <Link href={`/property/${item.slug}`} target="_blank">
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Live Page</span>
                        </Link>
                      </Button>
                    ) : null}

                    {item.status === "DRAFT" || item.status === "CHANGES_REQUESTED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={isBusy}
                        onClick={() =>
                          void runStatusAction(
                            item,
                            item.status === "CHANGES_REQUESTED"
                              ? "RESUBMIT"
                              : "SUBMIT"
                          )
                        }
                        className="gap-1"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>
                          {item.status === "CHANGES_REQUESTED"
                            ? "Resubmit"
                            : "Submit"}
                        </span>
                      </Button>
                    ) : null}

                    {item.status === "REJECTED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void runStatusAction(item, "REOPEN_DRAFT")}
                      >
                        Reopen Draft
                      </Button>
                    ) : null}

                    {item.status === "ACTIVE" ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => void runStatusAction(item, "PAUSE")}
                          className="gap-1"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          <span>Pause</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={isBusy}
                          onClick={() =>
                            void runStatusAction(
                              item,
                              isRental ? "MARK_RENTED" : "MARK_SOLD"
                            )
                          }
                        >
                          {isRental ? "Mark Rented" : "Mark Sold"}
                        </Button>
                      </>
                    ) : null}

                    {item.status === "PAUSED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        disabled={isBusy}
                        onClick={() => void runStatusAction(item, "RESUME")}
                        className="gap-1"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>Resume Live</span>
                      </Button>
                    ) : null}

                    {item.status !== "ARCHIVED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => void runStatusAction(item, "ARCHIVE")}
                        title="Archive Listing"
                        className="px-2 text-muted-foreground hover:text-destructive"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
          <span>
            Page {data.page} of {data.totalPages} ({data.totalCount} results)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => void fetchInventory(page - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page >= data.totalPages || loading}
              onClick={() => void fetchInventory(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
