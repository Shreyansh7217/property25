"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, ExternalLink, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCodeWords } from "@/lib/property/listing-words";

export interface AdminAgencyRowDto {
  id: string;
  name: string;
  slug: string;
  status: string;
  headquartersCity: string | null;
  reraRegistrationNo: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  memberCount: number;
  propertyCount: number;
  enquiryCount: number;
  ownerName: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export function AdminAgenciesConsole({
  initialData,
}: {
  initialData: {
    items: AdminAgencyRowDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}) {
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [loading, setLoading] = React.useState(false);

  async function reload(nextQ = q, nextStatus = status) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: nextStatus,
        page: "1",
        pageSize: "25",
      });
      if (nextQ.trim()) params.set("q", nextQ.trim());
      const res = await fetch(`/api/admin/agencies?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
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
              placeholder="Search agency name, city, slug, RERA..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter agency verification status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              void reload(q, e.target.value);
            }}
            className="h-9 rounded-md border border-border bg-surface px-3 text-xs font-medium"
          >
            <option value="ALL">All Agency Statuses</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="VERIFIED">Verified</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={loading}
            onClick={() => void reload()}
          >
            Filter Agencies
          </Button>
        </div>

        <Badge variant="outline" className="text-xs">
          {data.totalCount} Agencies
        </Badge>
      </div>

      <div className="space-y-3">
        {data.items.length === 0 ? (
          <Card className="border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No real estate agencies match the active filter.
          </Card>
        ) : (
          data.items.map((agency) => (
            <Card key={agency.id} className="border-border bg-surface shadow-subtle">
              <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-foreground">
                      {agency.name}
                    </span>
                    <Badge
                      variant={
                        agency.status === "VERIFIED"
                          ? "success"
                          : agency.status === "PENDING_VERIFICATION"
                            ? "warning"
                            : "destructive"
                      }
                      className="text-[10px]"
                    >
                      {formatCodeWords(agency.status)}
                    </Badge>
                    {agency.headquartersCity ? (
                      <Badge variant="outline" className="text-[10px]">
                        {agency.headquartersCity}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Owner: {agency.ownerName ?? "—"} · Email: {agency.contactEmail ?? "—"}
                    {agency.reraRegistrationNo ? ` · RERA: ${agency.reraRegistrationNo}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {agency.memberCount} members
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" />
                      {agency.propertyCount} properties
                    </span>
                    <span>{agency.enquiryCount} enquiries</span>
                  </div>
                </div>

                <Button asChild size="sm" variant="accent" className="shrink-0 gap-1.5">
                  <Link href={`/admin/agencies/${agency.id}`}>
                    <span>Inspect &amp; Moderate</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
