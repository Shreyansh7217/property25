"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ProjectSummary } from "@/types";

/**
 * Future-Ready Project Comparison Table Primitive (Property25 Phase 21)
 * Strictly compares real recorded project fields (Developer, Location, Price Range,
 * Possession Status, Towers, Total Units, RERA). Zero invented scores or ratings.
 */
export function ProjectComparisonTable({
  projects,
}: {
  projects: readonly ProjectSummary[];
}) {
  if (projects.length < 2) return null;

  const formatRange = (p: ProjectSummary) => {
    if (p.priceRangeMin && p.priceRangeMax) {
      return `${formatIndianPrice(p.priceRangeMin).compactFormatted} – ${formatIndianPrice(p.priceRangeMax).compactFormatted}`;
    }
    if (p.priceRangeMin) {
      return `From ${formatIndianPrice(p.priceRangeMin).compactFormatted}`;
    }
    return "Price on Request";
  };

  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="font-display text-lg font-bold text-foreground">
          Side-by-Side Project Comparison
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto p-5">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-warm/50 text-foreground">
              <th className="w-40 px-3 py-3 font-semibold uppercase tracking-wide text-muted-foreground">
                Specification
              </th>
              {projects.map((p) => (
                <th key={p.id} className="px-3 py-3">
                  <Link
                    href={`/projects/${encodeURIComponent(p.slug)}`}
                    className="inline-flex items-center gap-1 font-display text-sm font-bold text-foreground transition-colors hover:text-primary"
                  >
                    <span>{p.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">Developer</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 font-medium text-foreground">
                  {p.builderName}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">Location</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 text-foreground/85">
                  {p.location.locality}, {p.location.city}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">Price Range</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 font-display font-bold text-foreground tabular-nums">
                  {formatRange(p)}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">Possession</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 text-foreground/85">
                  {p.possessionStatus.replaceAll("_", " ")}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">Towers / Units</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 text-foreground/85 tabular-nums">
                  {p.totalTowers || p.totalUnits
                    ? [
                        p.totalTowers ? `${p.totalTowers} Towers` : null,
                        p.totalUnits ? `${p.totalUnits.toLocaleString("en-IN")} Units` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : "Not disclosed"}
                </td>
              ))}
            </tr>
            <tr>
              <th className="px-3 py-3 font-semibold text-muted-foreground">RERA Number</th>
              {projects.map((p) => (
                <td key={p.id} className="px-3 py-3 font-mono text-[11px] text-slate-blue-700">
                  {p.reraRegistrationNo ?? "Not published"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

/**
 * Reusable Housing Society Profile Primitive (Property25 Phase 21)
 */
export interface SocietyProfilePreviewItem {
  id: string;
  name: string;
  locality: string;
  city: string;
  developerName?: string | null;
  totalTowers?: number | null;
  totalUnits?: number | null;
  resaleCount?: number;
  rentalCount?: number;
  reraRegistrationNo?: string | null;
}

export function SocietyProfileSummary({
  society,
}: {
  society: SocietyProfilePreviewItem;
}) {
  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge variant="outline" className="mb-2 text-[10px] font-semibold">
              Housing Society
            </Badge>
            <h2 className="font-display text-lg font-bold text-foreground">
              {society.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>
                {society.locality}, {society.city}
              </span>
            </p>
          </div>
          {society.reraRegistrationNo ? (
            <Badge variant="outline" className="gap-1 font-mono text-[10px] text-slate-blue-700">
              <ShieldCheck className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>{society.reraRegistrationNo}</span>
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-border/70 pt-3 text-xs text-muted-foreground tabular-nums">
          {society.developerName ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>{society.developerName}</span>
            </span>
          ) : null}
          {society.totalTowers ? <span>{society.totalTowers} Towers</span> : null}
          {society.totalUnits ? (
            <span>{society.totalUnits.toLocaleString("en-IN")} Units</span>
          ) : null}
          {typeof society.resaleCount === "number" && society.resaleCount > 0 ? (
            <span className="font-semibold text-foreground">
              {society.resaleCount} Resale
            </span>
          ) : null}
          {typeof society.rentalCount === "number" && society.rentalCount > 0 ? (
            <span className="font-semibold text-foreground">
              {society.rentalCount} Rentals
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
