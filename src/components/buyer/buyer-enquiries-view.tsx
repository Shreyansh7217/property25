"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Loader2,
  MapPin,
  MessageSquare,
  PhoneCall,
  Search,
  XCircle,
} from "lucide-react";
import { useSettledImage } from "@/components/ui/use-settled-image";
import {
  CustomerAccountLayout,
  type CustomerAccountSectionKey,
} from "@/components/customer-account/customer-account-layout";
import { formatCustomerIstDateTime } from "@/components/customer-account/customer-account-utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Pager, usePager } from "@/components/buyer/pager";
import { useInBuyerShell } from "@/components/buyer/buyer-shell-context";
import {
  ENQUIRY_INTENT_LABELS,
  enquiryIntentLabel,
  enquiryNextStep,
  filterEnquiries,
  NO_ENQUIRY_FILTERS,
  type EnquiryFilters,
} from "@/lib/buyer/enquiry-filter";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type {
  CrmPortalsConfigPayload,
  SiteVisitStatusValue,
} from "@/validations/crm";
import type { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";

type RawBuyerEnquiryItem = Awaited<
  ReturnType<typeof listBuyerEnquiriesAndVisits>
>["items"][number];

export type BuyerEnquiryItem = Omit<RawBuyerEnquiryItem, "property" | "project"> & {
  project?: RawBuyerEnquiryItem["project"];
  property:
    | (Omit<
        NonNullable<RawBuyerEnquiryItem["property"]>,
        "transactionType" | "listingPurposeCode"
      > & {
        transactionType?: string | null;
        listingPurposeCode?: string | null;
      })
    | null;
};

/** Listing photos need a signed-in, reachable viewer; without that the plain icon shows instead. */
function EnquiryPhoto({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = React.useState(false);
  const imageRef = useSettledImage(src, { onError: () => setFailed(true) });
  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-blue-700/60">
        <Building2 className="h-6 w-6" aria-hidden="true" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={imageRef} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
  );
}

function EnquiryProjectName({ project }: { project: BuyerEnquiryItem["project"] }) {
  if (!project) return "Property enquiry";
  return project.isLive ? (
    <Link href={`/projects/${encodeURIComponent(project.slug)}`} className="hover:text-primary hover:underline">
      {project.name}
    </Link>
  ) : (
    project.name
  );
}

function enquiryBadgeVariant(
  tone: "neutral" | "accent" | "success" | "warning"
): "success" | "warm" | "warning" | "secondary" {
  if (tone === "success") return "success";
  if (tone === "accent") return "warm";
  if (tone === "warning") return "warning";
  return "secondary";
}

function visitBadgeMeta(status: SiteVisitStatusValue): {
  label: string;
  variant: "success" | "warning" | "secondary" | "info";
} {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed Visit", variant: "success" };
    case "RESCHEDULED":
    case "RESCHEDULE_REQUESTED":
      return { label: "Reschedule Proposed", variant: "warning" };
    case "COMPLETED":
      return { label: "Visit Completed", variant: "success" };
    case "CANCELLED":
    case "DECLINED":
    case "NO_SHOW":
      return { label: status.replaceAll("_", " "), variant: "secondary" };
    default:
      return { label: "Requested (Awaiting Confirmation)", variant: "info" };
  }
}

export function BuyerEnquiriesView({
  initialItems,
  cms,
  initialPurposeFilter = "all",
  unreadNotifications,
  onSelectSection,
  focusEnquiryId,
}: {
  initialItems: BuyerEnquiryItem[];
  cms: CrmPortalsConfigPayload;
  initialPurposeFilter?: "all" | "buy" | "rent";
  unreadNotifications?: number;
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
  /** Opens this enquiry straight away, for links from notifications. */
  focusEnquiryId?: string;
}) {
  const inBuyerShell = useInBuyerShell();
  const [items, setItems] = React.useState<BuyerEnquiryItem[]>(initialItems);
  const [filters, setFilters] = React.useState<EnquiryFilters>({ ...NO_ENQUIRY_FILTERS, purpose: initialPurposeFilter });
  const { purpose: purposeFilter, status: statusFilter } = filters;
  const setFilter = <K extends keyof EnquiryFilters>(key: K, value: EnquiryFilters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const setPurposeFilter = (value: EnquiryFilters["purpose"]) => setFilter("purpose", value);
  const setStatusFilter = (value: EnquiryFilters["status"]) => setFilter("status", value);
  const focused = focusEnquiryId ? initialItems.find((item) => item.id === focusEnquiryId) : undefined;
  const [detailEnquiry, setDetailEnquiry] =
    React.useState<BuyerEnquiryItem | null>(focused ?? null);
  const [cancellingVisitId, setCancellingVisitId] = React.useState<string | null>(
    null
  );
  const [cancelReason, setCancelReason] = React.useState("");
  const [busyVisitId, setBusyVisitId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const filteredItems = React.useMemo(() => filterEnquiries(items, filters), [items, filters]);
  const pager = usePager(filteredItems, 10, JSON.stringify(filters));
  const cities = [...new Set(items.flatMap((item) => item.property?.city ?? []))].sort();
  const intents = Object.keys(ENQUIRY_INTENT_LABELS).filter((intent) => items.some((item) => item.intent === intent));
  const filtered = (Object.keys(NO_ENQUIRY_FILTERS) as Array<keyof EnquiryFilters>).some(
    (key) => key !== "sort" && filters[key].trim() !== NO_ENQUIRY_FILTERS[key]
  );
  const browseHref = purposeFilter === "rent" ? "/properties?purpose=rent" : "/properties?purpose=buy";
  const selectClass =
    "h-10 min-w-0 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25";

  async function submitCancelVisit(visitId: string) {
    if (cancelReason.trim().length < 3) {
      setErrorMsg(
        "Please enter a short reason before cancelling the site visit."
      );
      return;
    }

    setBusyVisitId(visitId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/buyer/site-visits/${encodeURIComponent(visitId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: cancelReason.trim() }),
        }
      );
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setErrorMsg(
          data?.message ?? data?.error ?? "Unable to cancel site visit."
        );
        return;
      }

      setItems((prev) =>
        prev.map((enq) => ({
          ...enq,
          siteVisits: enq.siteVisits.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  status: "CANCELLED",
                  canCancel: false,
                  cancellationReason: cancelReason.trim(),
                }
              : v
          ),
        }))
      );
      setCancellingVisitId(null);
      setCancelReason("");
      setFeedback("Your site visit request has been cancelled.");
    } catch {
      setErrorMsg("Network error while cancelling site visit.");
    } finally {
      setBusyVisitId(null);
    }
  }

  return (
    <CustomerAccountLayout
      activeSection="enquiries"
      eyebrow={
        purposeFilter === "rent"
          ? "Tenant Rental Enquiry Tracker"
          : "Home-Seeker Enquiry Tracker"
      }
      title={cms.buyerHeading}
      description={cms.buyerIntro}
      badgeText={`${filteredItems.length} ${
        filteredItems.length === 1 ? "Enquiry" : "Enquiries"
      }`}
      unreadNotifications={unreadNotifications}
      onSelectSection={onSelectSection}
      headerAction={
        <Button asChild variant="primary" size="sm">
          <Link
            href={browseHref}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Browse Properties</span>
          </Link>
        </Button>
      }
    >
      {/* Filters & Status Semantics Note */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter enquiries by purpose"
            className="inline-flex w-fit rounded-lg border border-border bg-warm/60 p-1"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "buy", label: "Buy" },
                { value: "rent", label: "Rent & PG" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={purposeFilter === tab.value}
                onClick={() => setPurposeFilter(tab.value)}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-3 text-xs font-semibold transition",
                  purposeFilter === tab.value
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter enquiries by status"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { value: "all", label: "All statuses" },
                { value: "awaiting", label: "Submitted" },
                { value: "responded", label: "Advertiser responded" },
                { value: "visits", label: "Site visits" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.value}
                type="button"
                aria-pressed={statusFilter === pill.value}
                onClick={() => setStatusFilter(pill.value)}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold transition",
                  statusFilter === pill.value
                    ? "border-primary/30 bg-primary-subtle text-primary"
                    : "border-border bg-surface text-muted-foreground hover:bg-warm/50 hover:text-foreground"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {items.length > 1 ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <div className="relative col-span-2 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search your enquiries"
                placeholder="Search property, place or message"
                value={filters.query}
                onChange={(event) => setFilter("query", event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            <select aria-label="Filter enquiries by type" value={filters.intent} onChange={(event) => setFilter("intent", event.target.value)} className={selectClass}>
              <option value="all">All types</option>
              {intents.map((intent) => (
                <option key={intent} value={intent}>
                  {enquiryIntentLabel(intent)}
                </option>
              ))}
            </select>
            {cities.length > 1 ? (
              <select aria-label="Filter enquiries by city" value={filters.city} onChange={(event) => setFilter("city", event.target.value)} className={selectClass}>
                <option value="all">All cities</option>
                {cities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            ) : null}
            <select aria-label="Filter enquiries by date" value={filters.days} onChange={(event) => setFilter("days", event.target.value)} className={selectClass}>
              <option value="">Any time</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
            <select aria-label="Sort enquiries" value={filters.sort} onChange={(event) => setFilter("sort", event.target.value as EnquiryFilters["sort"])} className={selectClass}>
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
            </select>
            {filtered ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setFilters(NO_ENQUIRY_FILTERS)}>
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : null}

        <p className="flex items-start gap-2 rounded-xl border border-border bg-warm/50 px-3.5 py-2.5 text-xs leading-5 text-muted-foreground">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>{cms.buyerStatusHelpCopy}</span>
        </p>
      </div>

      {focusEnquiryId && !focused ? (
        <Alert tone="warning">That enquiry is not in your account, or it is no longer available. Your other enquiries are below.</Alert>
      ) : null}
      {feedback ? <Alert tone="success">{feedback}</Alert> : null}
      {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          badge="Enquiry History"
          title={
            items.length > 0
              ? "No enquiries match this filter"
              : cms.buyerEmptyTitle
          }
          description={
            items.length > 0
              ? "Reset your purpose or status filter to see all submitted enquiries and visit requests."
              : cms.buyerEmptyDescription
          }
          actions={
            items.length > 0 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setFilters(NO_ENQUIRY_FILTERS)}
              >
                Show all enquiries ({items.length})
              </Button>
            ) : (
              <Button asChild variant="primary" size="sm">
                <Link
                  href={browseHref}
                >
                  {purposeFilter === "rent"
                    ? "Browse Rental Properties"
                    : "Browse Properties"}
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {pager.items.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
            >
              {/* Enquiry Header Row */}
              <div className="border-b border-border bg-warm/40 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Property Thumbnail */}
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-warm sm:h-20 sm:w-28">
                      {item.property?.coverImageUrl ? (
                        <EnquiryPhoto src={item.property.coverImageUrl} alt={item.property.title} />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-blue-700/60">
                          <Building2 className="h-6 w-6" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={enquiryBadgeVariant(item.buyerStatusTone)}
                          className="text-[11px]"
                        >
                          {item.buyerStatusLabel}
                        </Badge>
                        <Badge variant="outline" className="text-[11px]">
                          {enquiryIntentLabel(item.intent)}
                        </Badge>
                      </div>

                      <h2 className="font-display text-base font-bold leading-snug text-foreground sm:text-[17px]">
                        {item.property ? (
                          item.property.isLive ? (
                            <Link
                              href={`/property/${encodeURIComponent(item.property.slug)}`}
                              className="inline-flex items-center gap-1.5 hover:text-primary hover:underline"
                            >
                              <span>{item.property.title}</span>
                              <ExternalLink
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : (
                            <span>{item.property.title}</span>
                          )
                        ) : (
                          <EnquiryProjectName project={item.project} />
                        )}
                      </h2>

                      {item.property ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            <span>
                              {item.property.locality}, {item.property.city}
                            </span>
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {formatIndianPrice(item.property.price).compactFormatted}
                            {item.property.priceFrequency === "MONTHLY"
                              ? "/mo"
                              : item.property.priceFrequency === "PER_BED_MONTHLY"
                                ? "/bed/mo"
                                : ""}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            <span>{item.property.advertiserDisplayName}</span>
                          </span>
                        </div>
                      ) : item.project ? (
                        <p className="text-xs text-muted-foreground">
                          {[item.project.place, item.project.developerName].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:text-right">
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      <p className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span suppressHydrationWarning>
                          Sent {formatCustomerIstDateTime(item.createdAt)} IST
                        </span>
                      </p>
                      {item.respondedAt ? (
                        <p suppressHydrationWarning className="mt-0.5 font-medium text-success">
                          Advertiser updated{" "}
                          {formatCustomerIstDateTime(item.respondedAt)} IST
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDetailEnquiry(item)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Details</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Message & Site Visits Body */}
              <div className="space-y-4 p-4 sm:p-5">
                <p className="text-sm font-medium text-foreground">{enquiryNextStep(item)}</p>
                <div className="rounded-xl border border-border bg-warm/35 p-3.5 text-xs">
                  <p className="font-semibold text-foreground">
                    Your Enquiry Message
                  </p>
                  <p className="mt-1 whitespace-pre-wrap leading-5 text-muted-foreground">
                    {item.message}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-4 text-muted-foreground">
                    <PhoneCall className="mt-0.5 h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span>
                      Preferred Contact:{" "}
                      <strong className="font-semibold text-foreground">
                        {item.preferredContactMethod}
                      </strong>
                      {item.preferredCallbackTime
                        ? ` · Callback Window: ${item.preferredCallbackTime}`
                        : ""}
                    </span>
                  </p>
                </div>

                {item.siteVisits.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <CalendarClock
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                      <span>Site Visit Requests ({item.siteVisits.length})</span>
                    </p>
                    {item.siteVisits.map((visit) => {
                      const badge = visitBadgeMeta(visit.status);
                      const isOpenCancel = cancellingVisitId === visit.id;
                      return (
                        <div
                          key={visit.id}
                          className="rounded-xl border border-border bg-surface p-3.5 text-xs"
                        >
                          <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={badge.variant} className="text-[11px]">
                                  {badge.label}
                                </Badge>
                                <span className="font-semibold tabular-nums text-foreground">
                                  {formatCustomerIstDateTime(visit.scheduledAt)} IST
                                </span>
                                {visit.requestedWindow ? (
                                  <span className="text-muted-foreground">
                                    ({visit.requestedWindow})
                                  </span>
                                ) : null}
                              </div>
                              {visit.cancellationReason ? (
                                <p className="text-[11px] text-muted-foreground">
                                  Note: {visit.cancellationReason}
                                </p>
                              ) : null}
                            </div>

                            {visit.canCancel && !isOpenCancel ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="gap-1.5 self-start sm:self-auto"
                                onClick={() => {
                                  setCancellingVisitId(visit.id);
                                  setCancelReason("");
                                  setErrorMsg(null);
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Cancel Visit</span>
                              </Button>
                            ) : null}
                          </div>

                          {isOpenCancel ? (
                            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
                              <input
                                type="text"
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder="Reason for cancelling (e.g., Schedule changed)"
                                className="h-9 flex-1 rounded-lg border border-input bg-surface px-3 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                              />
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={busyVisitId === visit.id}
                                  onClick={() => void submitCancelVisit(visit.id)}
                                >
                                  {busyVisitId === visit.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    "Confirm Cancel"
                                  )}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setCancellingVisitId(null)}
                                >
                                  Keep
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
          <Pager pager={pager} noun="enquiries" />
        </div>
      )}

      {/* Enquiry Detail Modal (Customer-Safe Fields Only — Zero Internal CRM Notes) */}
      <Dialog
        open={Boolean(detailEnquiry)}
        onOpenChange={(open) => {
          if (!open) setDetailEnquiry(null);
        }}
      >
        <DialogContent className="property25-theme max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-modal">
          {detailEnquiry ? (
            <>
              <DialogHeader className="text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={enquiryBadgeVariant(detailEnquiry.buyerStatusTone)}
                  >
                    {detailEnquiry.buyerStatusLabel}
                  </Badge>
                  <Badge variant="outline">
                    {enquiryIntentLabel(detailEnquiry.intent)}
                  </Badge>
                </div>
                <DialogTitle className="mt-2 font-display text-lg font-bold text-foreground">
                  {detailEnquiry.property?.title ?? "Property Enquiry Details"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Submitted {formatCustomerIstDateTime(detailEnquiry.createdAt)}{" "}
                  IST
                  {detailEnquiry.property
                    ? ` · ${detailEnquiry.property.locality}, ${detailEnquiry.property.city}`
                    : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-border bg-warm/50 p-3.5 space-y-1.5">
                  <p className="font-semibold text-foreground">
                    Submitted Message
                  </p>
                  <p className="whitespace-pre-wrap leading-5 text-muted-foreground">
                    {detailEnquiry.message}
                  </p>
                </div>
                <p className="text-sm text-foreground">
                  <strong className="font-semibold">Next: </strong>
                  {enquiryNextStep(detailEnquiry)}
                </p>

                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3.5">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Advertiser
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {detailEnquiry.property?.advertiserDisplayName ??
                        "Property Advertiser"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Preferred Contact
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {detailEnquiry.preferredContactMethod}
                      {detailEnquiry.preferredCallbackTime
                        ? ` (${detailEnquiry.preferredCallbackTime})`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Advertiser Update
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                      {detailEnquiry.respondedAt
                        ? `${formatCustomerIstDateTime(detailEnquiry.respondedAt)} IST`
                        : "Awaiting response"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Site Visits
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {detailEnquiry.siteVisits.length} requested
                    </dd>
                  </div>
                </dl>

                {detailEnquiry.property ? (
                  <p className="text-muted-foreground">
                    Listing reference <span className="font-mono font-semibold text-foreground">{detailEnquiry.property.referenceCode}</span>
                    {" · "}
                    <Link href={`/report-listing?property=${encodeURIComponent(detailEnquiry.property.referenceCode)}`} className="font-semibold text-primary underline-offset-4 hover:underline">
                      Report this listing
                    </Link>
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {inBuyerShell && detailEnquiry.siteVisits.length > 0 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href="/dashboard/buyer/visits">Open site visits</Link>
                    </Button>
                  ) : null}
                  {detailEnquiry.property?.isLive ? (
                    <Button asChild variant="primary" size="sm">
                      <Link
                        href={`/property/${encodeURIComponent(detailEnquiry.property.slug)}`}
                      >
                        <span>View Property</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailEnquiry(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </CustomerAccountLayout>
  );
}
