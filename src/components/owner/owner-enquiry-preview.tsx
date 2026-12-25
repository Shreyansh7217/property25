"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Clock3, MessageSquareText } from "lucide-react";
import {
  formatIstCompact,
  getBuyerInitials,
  getOwnerEnquiryIntentLabel,
  getOwnerEnquiryStatusMeta,
} from "@/components/owner/owner-enquiry-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { OwnerEnquiryItemDto } from "@/modules/owner/service";

export interface OwnerEnquiryPreviewProps {
  enquiries: OwnerEnquiryItemDto[];
  totalEnquiries: number;
  emptyNotice: string;
}

/**
 * Approachable owner-facing buyer enquiry preview on the Owner Overview.
 * Intentionally omits private phone/email strings from the overview surface
 * (owners inspect contact details only inside the authorized Enquiry Inbox).
 */
export function OwnerRecentEnquiriesCard({
  enquiries,
  totalEnquiries,
  emptyNotice,
}: OwnerEnquiryPreviewProps) {
  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 px-5 py-4">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
            <MessageSquareText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Recent Buyer Enquiries</span>
          </CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {totalEnquiries === 0
              ? "Verified inquiries from interested buyers and tenants"
              : `${totalEnquiries.toLocaleString("en-IN")} total ${totalEnquiries === 1 ? "enquiry" : "enquiries"} across your properties`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden h-9 gap-1 px-2.5 text-xs font-medium text-slate-blue-700 hover:bg-background hover:text-primary sm:inline-flex"
          >
            <Link href="/dashboard/owner/enquiries?tab=visits">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Site Visits</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 shrink-0 gap-1 px-2.5 text-xs font-semibold text-primary hover:bg-primary/5"
          >
            <Link href="/dashboard/owner/enquiries">
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {enquiries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-6 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-slate-blue-700">
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              No buyer enquiries yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {emptyNotice && !emptyNotice.includes("Prompt 13")
                ? emptyNotice
                : "Enquiries for your properties will appear here when prospective buyers contact you through Property25."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.slice(0, 5).map((enq) => {
              const statusMeta = getOwnerEnquiryStatusMeta(enq.status);
              const query = new URLSearchParams({ enquiryId: enq.id });
              if (enq.propertyId) query.set("propertyId", enq.propertyId);

              return (
                <Link
                  key={enq.id}
                  href={`/dashboard/owner/enquiries?${query.toString()}`}
                  className="group block rounded-xl border border-border/80 bg-background/50 p-3.5 transition-colors hover:border-primary/35 hover:bg-background"
                >
                  <div className="flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                        enq.status === "NEW"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                      )}
                    >
                      {getBuyerInitials(enq.senderDisplayName)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                          {enq.senderDisplayName}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn("gap-1 text-[10px] font-semibold", statusMeta.badgeClass)}
                        >
                          <span
                            aria-hidden="true"
                            className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dotClass)}
                          />
                          {statusMeta.label}
                        </Badge>
                      </div>

                      {enq.propertyTitle ? (
                        <p className="truncate text-xs font-medium text-slate-blue-700">
                          {enq.propertyTitle}
                        </p>
                      ) : null}

                      {enq.message ? (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {enq.message}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                        <span className="rounded bg-surface px-1.5 py-0.5 font-medium text-foreground/80">
                          {getOwnerEnquiryIntentLabel(enq.intent)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock3 className="h-3 w-3" aria-hidden="true" />
                          {formatIstCompact(enq.createdAt)} IST
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
