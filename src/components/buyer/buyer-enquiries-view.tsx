"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { CrmPortalsConfigPayload, SiteVisitStatusValue } from "@/validations/crm";
import type { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";

type RawBuyerEnquiryItem = Awaited<
  ReturnType<typeof listBuyerEnquiriesAndVisits>
>["items"][number];
export type BuyerEnquiryItem = Omit<RawBuyerEnquiryItem, "property"> & {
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

function formatIstDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function toneClass(tone: "neutral" | "accent" | "success" | "warning"): string {
  if (tone === "success") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (tone === "accent") {
    return "border-accent/30 bg-accent/10 text-accent";
  }
  if (tone === "warning") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300";
  }
  return "border-border bg-surface-muted text-muted-foreground";
}

function visitStatusBadge(status: SiteVisitStatusValue): { label: string; cls: string } {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmed Visit",
        cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      };
    case "RESCHEDULED":
    case "RESCHEDULE_REQUESTED":
      return {
        label: "Reschedule Proposed",
        cls: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
      };
    case "COMPLETED":
      return {
        label: "Visit Completed",
        cls: "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300",
      };
    case "CANCELLED":
    case "DECLINED":
    case "NO_SHOW":
      return {
        label: status.replaceAll("_", " "),
        cls: "border-border bg-surface-muted text-muted-foreground",
      };
    default:
      return {
        label: "Requested (Awaiting Confirmation)",
        cls: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
      };
  }
}

export function BuyerEnquiriesView({
  initialItems,
  cms,
  initialPurposeFilter = "all",
}: {
  initialItems: BuyerEnquiryItem[];
  cms: CrmPortalsConfigPayload;
  initialPurposeFilter?: "all" | "buy" | "rent";
}) {
  const [items, setItems] = React.useState<BuyerEnquiryItem[]>(initialItems);
  const [purposeFilter, setPurposeFilter] = React.useState<"all" | "buy" | "rent">(
    initialPurposeFilter
  );
  const [cancellingVisitId, setCancellingVisitId] = React.useState<string | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");
  const [busyVisitId, setBusyVisitId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const isRentalEnquiry = (item: BuyerEnquiryItem) =>
    item.property?.priceFrequency === "MONTHLY" ||
    item.property?.priceFrequency === "PER_BED_MONTHLY" ||
    item.property?.transactionType === "RENT" ||
    item.property?.transactionType === "PG" ||
    item.property?.listingPurposeCode === "RENT" ||
    item.property?.listingPurposeCode === "LEASE";

  const filteredItems = React.useMemo(() => {
    if (purposeFilter === "rent") return items.filter(isRentalEnquiry);
    if (purposeFilter === "buy") return items.filter((item) => !isRentalEnquiry(item));
    return items;
  }, [items, purposeFilter]);

  async function submitCancelVisit(visitId: string) {
    if (cancelReason.trim().length < 3) {
      setErrorMsg("Please enter a short reason before cancelling the site visit.");
      return;
    }

    setBusyVisitId(visitId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/buyer/site-visits/${visitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data?.error ?? data?.message ?? "Unable to cancel site visit.");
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
      setFeedback("Your site visit request has been cancelled cleanly.");
    } catch {
      setErrorMsg("Network error while cancelling site visit.");
    } finally {
      setBusyVisitId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              {purposeFilter === "rent" ? "Tenant Rental Enquiry Tracker" : "Home-Seeker Enquiry Tracker"}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
              {cms.buyerHeading}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{cms.buyerIntro}</p>
          </div>
          <div
            role="group"
            aria-label="Filter enquiries by purpose"
            className="inline-flex rounded-lg border border-border bg-surface-muted/40 p-1"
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
                className={`inline-flex h-8 items-center rounded-md px-2.5 text-xs font-semibold transition ${
                  purposeFilter === tab.value
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
          <span>{cms.buyerStatusHelpCopy}</span>
        </p>
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {errorMsg}
        </div>
      ) : null}

      {filteredItems.length === 0 ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
            <h2 className="mt-3 font-display text-lg font-bold text-foreground">
              {cms.buyerEmptyTitle}
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {cms.buyerEmptyDescription}
            </p>
            <Button asChild size="sm" className="mt-5">
              <Link href={purposeFilter === "rent" ? "/properties?purpose=rent" : "/search?intent=buy"}>
                {purposeFilter === "rent" ? "Browse Rental Properties" : "Browse Verified Properties"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <Card key={item.id} className="overflow-hidden border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/60 bg-surface-subtle/50 pb-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`border text-[11px] font-semibold ${toneClass(item.buyerStatusTone)}`}>
                        {item.buyerStatusLabel}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {item.intent.replaceAll("_", " ")}
                      </Badge>
                      {item.property?.referenceCode ? (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {item.property.referenceCode}
                        </span>
                      ) : null}
                    </div>
                    <CardTitle className="font-display text-base font-bold text-foreground">
                      {item.property ? (
                        item.property.isLive ? (
                          <Link
                            href={`/property/${item.property.slug}`}
                            className="inline-flex items-center gap-1.5 hover:text-accent hover:underline"
                          >
                            <span>{item.property.title}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span>{item.property.title}</span>
                        )
                      ) : (
                        "Property Enquiry"
                      )}
                    </CardTitle>
                    {item.property ? (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {item.property.locality}, {item.property.city}
                        </span>
                        <span className="font-semibold text-foreground">
                          {formatIndianPrice(item.property.price).compactFormatted}
                          {item.property.priceFrequency === "MONTHLY"
                            ? "/mo"
                            : item.property.priceFrequency === "PER_BED_MONTHLY"
                              ? "/bed/mo"
                              : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          {item.property.advertiserDisplayName}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <div className="text-left text-[11px] text-muted-foreground sm:text-right">
                    <p className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Sent {formatIstDateTime(item.createdAt)} IST
                    </p>
                    {item.respondedAt ? (
                      <p className="mt-0.5 text-emerald-700 dark:text-emerald-300">
                        Advertiser updated {formatIstDateTime(item.respondedAt)} IST
                      </p>
                    ) : null}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="rounded-xl border border-border bg-background p-3.5 text-xs">
                  <p className="font-semibold text-foreground">Your Enquiry Message</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{item.message}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Preferred Contact: <strong className="text-foreground">{item.preferredContactMethod}</strong>
                    {item.preferredCallbackTime ? ` · Callback Window: ${item.preferredCallbackTime}` : ""}
                  </p>
                </div>

                {item.siteVisits.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <CalendarClock className="h-4 w-4 text-accent" />
                      Site Visit Requests ({item.siteVisits.length})
                    </p>
                    {item.siteVisits.map((visit) => {
                      const badge = visitStatusBadge(visit.status);
                      const isOpenCancel = cancellingVisitId === visit.id;
                      return (
                        <div
                          key={visit.id}
                          className="rounded-xl border border-border bg-surface-subtle p-3.5 text-xs"
                        >
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={`border text-[11px] ${badge.cls}`}>
                                  {badge.label}
                                </Badge>
                                <span className="font-semibold text-foreground">
                                  {formatIstDateTime(visit.scheduledAt)} IST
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
                                className="gap-1.5"
                                onClick={() => {
                                  setCancellingVisitId(visit.id);
                                  setCancelReason("");
                                  setErrorMsg(null);
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel Visit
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
                                className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground"
                              />
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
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
                                  variant="ghost"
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
