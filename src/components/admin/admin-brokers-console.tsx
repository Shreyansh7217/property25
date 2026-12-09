"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export interface AdminBrokerRowDto {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  city: string | null;
  reraRegistrationNo: string | null;
  agencyName: string | null;
  agencyId: string | null;
  agencyRole: string | null;
  verificationId: string | null;
  verificationStatus: string;
  submittedAt: string | null;
  createdAt: string;
  listingCounts: {
    total: number;
    published: number;
    pending: number;
    drafts: number;
  };
}

export function AdminBrokersConsole({
  initialData,
}: {
  initialData: {
    items: AdminBrokerRowDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}) {
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [verificationStatus, setVerificationStatus] = React.useState("ALL");
  const [accountStatus, setAccountStatus] = React.useState("ALL");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function reload(
    nextQ = q,
    nextVerif = verificationStatus,
    nextAccount = accountStatus
  ) {
    setBusyId("FILTER");
    try {
      const params = new URLSearchParams({
        verificationStatus: nextVerif,
        accountStatus: nextAccount,
        page: "1",
        pageSize: "25",
      });
      if (nextQ.trim()) params.set("q", nextQ.trim());
      const res = await fetch(`/api/admin/users/brokers?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setBusyId(null);
    }
  }

  async function reviewBrokerVerification(
    verificationId: string,
    decision: "APPROVE" | "REJECT",
    brokerName: string
  ) {
    let reason: string | undefined;
    if (decision === "REJECT") {
      const promptReason = window.prompt(
        `Provide rejection feedback for ${brokerName} (min 5 characters):`
      );
      if (!promptReason || promptReason.trim().length < 5) return;
      reason = promptReason.trim();
    } else {
      reason = "Approved via Admin Brokers Console";
    }

    setBusyId(verificationId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/verifications/${verificationId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, reason }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update broker verification status.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Broker verification marked ${decision === "APPROVE" ? "VERIFIED" : "REJECTED"} for ${brokerName}.`,
      });
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void reload();
              }}
              placeholder="Search name, email, agency, or RERA..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter broker verification status"
            value={verificationStatus}
            onChange={(e) => {
              setVerificationStatus(e.target.value);
              void reload(q, e.target.value, accountStatus);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-xs font-medium"
          >
            <option value="ALL">All Verification States</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="NOT_SUBMITTED">Not Submitted</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            aria-label="Filter account status"
            value={accountStatus}
            onChange={(e) => {
              setAccountStatus(e.target.value);
              void reload(q, verificationStatus, e.target.value);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-xs font-medium"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <Button type="button" size="sm" variant="default" onClick={() => void reload()}>
            Apply Filter
          </Button>
        </div>

        <Badge variant="outline" className="text-xs">
          {data.totalCount} Brokers
        </Badge>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-success/40 bg-success/10 text-success"
          }`}
        >
          {feedback.type === "error" ? (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="space-y-3">
        {data.items.length === 0 ? (
          <Card className="border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No broker accounts match your active filters.
          </Card>
        ) : (
          data.items.map((broker) => (
            <Card key={broker.id} className="border-border bg-surface shadow-subtle">
              <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-foreground">
                      {broker.fullName}
                    </span>
                    <Badge
                      variant={
                        broker.verificationStatus === "VERIFIED"
                          ? "success"
                          : broker.verificationStatus === "PENDING_REVIEW"
                            ? "warning"
                            : "outline"
                      }
                      className="text-[10px]"
                    >
                      Verification: {broker.verificationStatus.replaceAll("_", " ")}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      Account: {broker.status}
                    </Badge>
                    {broker.agencyRole ? (
                      <Badge variant="accent" className="text-[10px]">
                        Agency {broker.agencyRole}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {broker.email}
                    {broker.city ? ` · ${broker.city}` : ""}
                    {broker.reraRegistrationNo ? ` · RERA: ${broker.reraRegistrationNo}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>
                      Listings: <strong className="text-foreground">{broker.listingCounts.total}</strong> total (
                      {broker.listingCounts.published} active, {broker.listingCounts.pending} pending)
                    </span>
                    {broker.agencyId && broker.agencyName ? (
                      <Link
                        href={`/admin/agencies/${broker.agencyId}`}
                        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        {broker.agencyName}
                      </Link>
                    ) : broker.agencyName ? (
                      <span>Declared Agency: {broker.agencyName}</span>
                    ) : (
                      <span>Independent Broker</span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {broker.verificationId &&
                  broker.verificationStatus === "PENDING_REVIEW" ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={busyId === broker.verificationId}
                        onClick={() =>
                          void reviewBrokerVerification(
                            broker.verificationId!,
                            "APPROVE",
                            broker.fullName
                          )
                        }
                        className="gap-1"
                      >
                        {busyId === broker.verificationId ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        <span>Approve Broker</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === broker.verificationId}
                        onClick={() =>
                          void reviewBrokerVerification(
                            broker.verificationId!,
                            "REJECT",
                            broker.fullName
                          )
                        }
                        className="gap-1 text-destructive"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    </>
                  ) : null}
                  <Button asChild size="sm" variant="outline" className="gap-1">
                    <Link href={`/admin/users?q=${encodeURIComponent(broker.email)}`}>
                      <span>User Record</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
