"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarCheck2, CalendarPlus, ExternalLink, Home, MapPin, MessageSquareText, XCircle } from "lucide-react";
import { formatCustomerIstDateTime } from "@/components/customer-account/customer-account-utils";
import { Pager, usePager } from "@/components/buyer/pager";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { buildVisitCalendarFile } from "@/lib/buyer/visit-calendar";
import { cn } from "@/lib/utils/cn";
import type { BuyerVisitDto, BuyerVisitGroup } from "@/modules/buyer/overview-service";

const GROUPS: Array<{ id: BuyerVisitGroup; label: string; empty: string }> = [
  { id: "upcoming", label: "Confirmed", empty: "No confirmed visits ahead. A visit moves here once the advertiser confirms it." },
  { id: "pending", label: "Awaiting confirmation", empty: "No visit requests are waiting for an answer." },
  { id: "past", label: "Past & cancelled", empty: "No earlier visits." },
];

function visitStatus(visit: BuyerVisitDto): { label: string; variant: BadgeProps["variant"]; detail: string } {
  switch (visit.status) {
    case "CONFIRMED":
      return visit.group === "past"
        ? { label: "Date passed", variant: "secondary", detail: "This confirmed visit date has passed." }
        : { label: "Confirmed", variant: "success", detail: "The advertiser confirmed this date and time." };
    case "RESCHEDULED":
    case "RESCHEDULE_REQUESTED":
      return { label: "New time proposed", variant: "warning", detail: "Agree on the time with the advertiser. It is not confirmed yet." };
    case "COMPLETED":
      return { label: "Completed", variant: "success", detail: "This visit took place." };
    case "CANCELLED":
      return { label: "Cancelled", variant: "secondary", detail: "This visit will not take place." };
    case "DECLINED":
      return { label: "Declined", variant: "secondary", detail: "The advertiser could not offer this visit." };
    case "NO_SHOW":
      return { label: "Missed", variant: "secondary", detail: "Recorded as not attended." };
    default:
      return visit.group === "past"
        ? { label: "Not confirmed", variant: "secondary", detail: "The date passed before the advertiser confirmed." }
        : { label: "Requested", variant: "warning", detail: "Waiting for the advertiser to confirm. This is not an appointment yet." };
  }
}

function VisitPhoto({ src }: { src: string | null }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-warm sm:h-24 sm:w-32">
      {src && !failed ? (
        <Image src={src} alt="" fill unoptimized sizes="128px" className="object-cover" onError={() => setFailed(true)} />
      ) : (
        <span className="flex h-full items-center justify-center text-slate-blue-700/60">
          <Home className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

export function BuyerVisitsView({ initialVisits, focusVisitId }: { initialVisits: BuyerVisitDto[]; focusVisitId?: string }) {
  const [visits, setVisits] = React.useState(initialVisits);
  const focused = focusVisitId ? visits.find((visit) => visit.id === focusVisitId) : undefined;
  const [group, setGroup] = React.useState<BuyerVisitGroup>(
    focused?.group ?? (visits.some((visit) => visit.group === "upcoming") ? "upcoming" : visits.some((visit) => visit.group === "pending") ? "pending" : "upcoming")
  );
  const [cancelling, setCancelling] = React.useState<BuyerVisitDto | null>(null);
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const current = React.useMemo(() => {
    const list = visits.filter((visit) => visit.group === group);
    // Soonest first for what lies ahead, latest first for what is over.
    return group === "past" ? list : list.reverse();
  }, [visits, group]);
  const pager = usePager(current, 10, group);

  React.useEffect(() => {
    if (focusVisitId) document.getElementById(`visit-${focusVisitId}`)?.scrollIntoView({ block: "center" });
  }, [focusVisitId]);

  async function cancelVisit(event: React.FormEvent) {
    event.preventDefault();
    if (!cancelling || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/buyer/site-visits/${encodeURIComponent(cancelling.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const body = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) throw new Error(body.message ?? "The visit could not be cancelled. Please try again.");
      setVisits((all) =>
        all.map((visit) =>
          visit.id === cancelling.id
            ? { ...visit, status: "CANCELLED", group: "past", canCancel: false, cancellationReason: reason.trim() }
            : visit
        )
      );
      setNotice(`Your visit to “${cancelling.title}” is cancelled. The advertiser has been told in Property25.`);
      setCancelling(null);
    } catch (reasonOf) {
      setError(reasonOf instanceof Error ? reasonOf.message : "The visit could not be cancelled.");
    } finally {
      setBusy(false);
    }
  }

  function addToCalendar(visit: BuyerVisitDto) {
    const file = buildVisitCalendarFile(visit);
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "property25-site-visit.ics";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (visits.length === 0) {
    return (
      <div className="space-y-4">
        {focusVisitId ? <Alert tone="warning">That visit is not in your account, or it is no longer available.</Alert> : null}
        <EmptyState
          icon={CalendarCheck2}
          title="No site visits yet"
          description="Open a property and choose Schedule Visit to suggest a date. It appears here straight away, and moves to Confirmed once the advertiser agrees."
          actions={
            <Button asChild variant="primary" size="sm">
              <Link href="/properties">Find a property to visit</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {focusVisitId && !focused ? <Alert tone="warning">That visit is not in your account, or it is no longer available.</Alert> : null}
      <div aria-live="polite">{notice ? <Alert tone="success">{notice}</Alert> : null}</div>
      <div role="group" aria-label="Show visits" className="flex flex-wrap gap-2">
        {GROUPS.map((entry) => {
          const count = visits.filter((visit) => visit.group === entry.id).length;
          return (
            <Button key={entry.id} type="button" size="sm" variant={group === entry.id ? "primary" : "outline"} aria-pressed={group === entry.id} onClick={() => setGroup(entry.id)}>
              {entry.label} <span className="tabular-nums">({count})</span>
            </Button>
          );
        })}
      </div>

      {current.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted-foreground">
          {GROUPS.find((entry) => entry.id === group)!.empty}
        </p>
      ) : (
        <ol className="space-y-3">
          {pager.items.map((visit) => {
            const status = visitStatus(visit);
            return (
              <li
                key={visit.id}
                id={`visit-${visit.id}`}
                className={cn("rounded-xl border bg-surface p-4 shadow-subtle sm:p-5", visit.id === focusVisitId ? "border-primary/50 ring-2 ring-primary/15" : "border-border")}
              >
                <div className="flex gap-4">
                  <VisitPhoto src={visit.coverImageUrl} />
                  <div className="min-w-0 flex-1">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <p className="mt-1.5 font-display text-base font-bold text-foreground">
                      <time dateTime={visit.scheduledAt}>{formatCustomerIstDateTime(visit.scheduledAt)} IST</time>
                    </p>
                    {visit.requestedWindow ? <p className="text-xs text-muted-foreground">Asked for: {visit.requestedWindow}</p> : null}
                    <h2 className="mt-1 break-words text-sm font-semibold text-foreground">{visit.title}</h2>
                    {visit.place ? (
                      <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {visit.place}
                      </p>
                    ) : null}
                  </div>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {status.detail}
                  {visit.advertiserName ? ` Advertiser: ${visit.advertiserName}.` : ""}
                </p>
                {visit.cancellationReason ? <p className="mt-1 break-words text-sm text-muted-foreground">Reason: {visit.cancellationReason}</p> : null}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {visit.group === "upcoming" ? (
                    <Button type="button" variant="primary" size="sm" onClick={() => addToCalendar(visit)}>
                      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                      Add to calendar
                    </Button>
                  ) : null}
                  {visit.enquiryId ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/dashboard/buyer/enquiries?enquiry=${visit.enquiryId}`}>
                        <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                        Enquiry
                      </Link>
                    </Button>
                  ) : null}
                  {visit.href ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={visit.href}>
                        View property
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                  {visit.canCancel ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => {
                        setCancelling(visit);
                        setReason("");
                        setError("");
                        setNotice("");
                      }}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {visit.group === "upcoming" ? "Cancel visit" : "Withdraw request"}
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Pager pager={pager} noun="visits" />
      {group !== "past" ? (
        <p className="text-sm text-muted-foreground">
          Need another time? Cancel here and ask for a new date on the property page, or agree on it with the advertiser directly.
        </p>
      ) : null}

      <Dialog open={Boolean(cancelling)} onOpenChange={(open) => !open && !busy && setCancelling(null)}>
        <DialogContent className="property25-theme max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle>{cancelling?.group === "upcoming" ? "Cancel this visit?" : "Withdraw this request?"}</DialogTitle>
            <DialogDescription>
              {cancelling ? `${cancelling.title}, ${formatCustomerIstDateTime(cancelling.scheduledAt)} IST. The advertiser sees your reason.` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={cancelVisit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="visit-cancel-reason" className="text-sm font-medium">Reason</label>
              <textarea
                id="visit-cancel-reason"
                required
                minLength={3}
                maxLength={300}
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example: my plans changed"
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
              />
            </div>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setCancelling(null)}>Keep it</Button>
              <Button type="submit" variant="destructive" isLoading={busy} disabled={reason.trim().length < 3}>
                {cancelling?.group === "upcoming" ? "Cancel visit" : "Withdraw request"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
