"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Info,
  MapPin,
  Scale,
  Share2,
} from "lucide-react";
import {
  buildLocalityComparisonRows,
  type LocalityComparisonTarget,
} from "@/lib/locality/intelligence-engine";
import type { LocalitySelectorOption } from "@/modules/locality/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SECTION_LABELS = {
  GEOGRAPHY: "Geographic Hierarchy",
  INVENTORY: "Published Property Inventory",
  SALE_INSIGHTS: "Sale Asking Price Insights",
  RENTAL_INSIGHTS: "Rental Market Insights",
  PROJECTS_FACILITIES: "New Projects & Facility Data",
} as const;

export function LocalityCompareWorkspace({
  localityA,
  localityB,
  availableLocalities,
  duplicateSelection,
  missingRequestedKeys,
}: {
  localityA: LocalityComparisonTarget | null;
  localityB: LocalityComparisonTarget | null;
  availableLocalities: readonly LocalitySelectorOption[];
  duplicateSelection: boolean;
  missingRequestedKeys: readonly string[];
}) {
  const router = useRouter();
  const [selectedA, setSelectedA] = React.useState(
    localityA?.canonicalKey ?? ""
  );
  const [selectedB, setSelectedB] = React.useState(
    localityB?.canonicalKey ?? ""
  );
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setSelectedA(localityA?.canonicalKey ?? "");
    setSelectedB(localityB?.canonicalKey ?? "");
  }, [localityA, localityB]);

  const navigateCompare = (nextA: string, nextB: string) => {
    const params = new URLSearchParams();
    if (nextA) params.set("a", nextA);
    if (nextB) params.set("b", nextB);
    const qs = params.toString();
    router.push(qs ? `/localities/compare?${qs}` : "/localities/compare");
  };

  const handleSwap = () => {
    if (!selectedA && !selectedB) return;
    navigateCompare(selectedB, selectedA);
  };

  const handleShare = async () => {
    if (!localityA || !localityB) return;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/localities/compare?a=${encodeURIComponent(
            localityA.canonicalKey
          )}&b=${encodeURIComponent(localityB.canonicalKey)}`
        : `/localities/compare?a=${encodeURIComponent(
            localityA.canonicalKey
          )}&b=${encodeURIComponent(localityB.canonicalKey)}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Clipboard unavailable
    }
  };

  const rows = React.useMemo(
    () =>
      localityA && localityB
        ? buildLocalityComparisonRows(localityA, localityB)
        : [],
    [localityA, localityB]
  );

  const groupedSections = React.useMemo(() => {
    const order: Array<keyof typeof SECTION_LABELS> = [
      "GEOGRAPHY",
      "INVENTORY",
      "SALE_INSIGHTS",
      "RENTAL_INSIGHTS",
      "PROJECTS_FACILITIES",
    ];
    return order.map((key) => ({
      key,
      title: SECTION_LABELS[key],
      rows: rows.filter((r) => r.section === key),
    }));
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="outline" className="mb-2 gap-1 border-accent/25 bg-accent/5 text-[11px] font-semibold text-accent">
                <Scale className="h-3 w-3" aria-hidden="true" />
                <span>Locality Intelligence Comparison</span>
              </Badge>
              <CardTitle className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Compare Localities Side by Side
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Evaluate published sale inventory, rental listings, category-separated asking
                ranges, and new projects across two canonical localities.
              </p>
            </div>

            {localityA && localityB ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleShare}
                className="gap-1.5 bg-surface text-xs font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Copy Comparison Link</span>
                  </>
                )}
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateCompare(selectedA, selectedB);
            }}
            className="grid grid-cols-1 gap-3 md:grid-cols-12"
          >
            <div className="md:col-span-5">
              <label
                htmlFor="locality-compare-a"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Locality A
              </label>
              <select
                id="locality-compare-a"
                value={selectedA}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedA(next);
                  navigateCompare(next, selectedB);
                }}
                className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="">Select first locality…</option>
                {availableLocalities.map((opt) => (
                  <option
                    key={opt.canonicalKey}
                    value={opt.canonicalKey}
                    disabled={opt.canonicalKey === selectedB}
                  >
                    {opt.localityName}, {opt.cityName}
                    {opt.activePropertyCount > 0
                      ? ` (${opt.activePropertyCount} active)`
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end justify-center md:col-span-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSwap}
                aria-label="Swap Locality A and Locality B"
                className="h-11 w-full gap-1.5 rounded-xl bg-surface text-xs"
              >
                <ArrowLeftRight className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Swap</span>
              </Button>
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="locality-compare-b"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Locality B
              </label>
              <select
                id="locality-compare-b"
                value={selectedB}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedB(next);
                  navigateCompare(selectedA, next);
                }}
                className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="">Select second locality…</option>
                {availableLocalities.map((opt) => (
                  <option
                    key={opt.canonicalKey}
                    value={opt.canonicalKey}
                    disabled={opt.canonicalKey === selectedA}
                  >
                    {opt.localityName}, {opt.cityName}
                    {opt.activePropertyCount > 0
                      ? ` (${opt.activePropertyCount} active)`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          </form>
        </CardContent>
      </Card>

      {duplicateSelection ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>Choose two distinct localities to compare side by side.</span>
        </div>
      ) : null}

      {missingRequestedKeys.length > 0 ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Requested locality identifier(s) could not be matched:{" "}
            {missingRequestedKeys.join(", ")}.
          </span>
        </div>
      ) : null}

      {localityA && localityB ? (
        <>
          {/* Honest Non-Advisory Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              Metrics reflect live published asking listings only. Missing categories
              show &ldquo;Data unavailable&rdquo; rather than zero. No subjective
              locality scores or investment recommendations are fabricated.
            </span>
          </div>

          {/* Desktop Comparison Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-section/60">
                  <th
                    scope="col"
                    className="w-56 border-r border-border p-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Metric
                  </th>
                  {[localityA, localityB].map((loc) => (
                    <th
                      key={loc.canonicalKey}
                      scope="col"
                      className="border-r border-border/80 p-4 last:border-r-0"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-accent">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {loc.cityName}, {loc.stateName}
                            </span>
                          </p>
                          <Link
                            href={loc.href}
                            className="mt-1 inline-flex items-center gap-1 font-display text-lg font-bold text-primary hover:text-accent hover:underline"
                          >
                            <span>{loc.localityName}</span>
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                        <Button asChild size="sm" variant="outline" className="h-8 bg-surface text-xs">
                          <Link href={loc.href}>Explore</Link>
                        </Button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupedSections.map((sec) => (
                  <React.Fragment key={sec.key}>
                    <tr className="border-y border-border bg-section">
                      <th
                        colSpan={3}
                        scope="colgroup"
                        className="px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-primary"
                      >
                        {sec.title}
                      </th>
                    </tr>
                    {sec.rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-border/70 hover:bg-section/40"
                      >
                        <th
                          scope="row"
                          className="border-r border-border bg-section/30 px-4 py-3 text-xs font-semibold text-primary"
                        >
                          {row.label}
                        </th>
                        <td className="border-r border-border/60 px-4 py-3 text-xs">
                          <p
                            className={
                              row.valueA === "Data unavailable"
                                ? "text-muted-foreground"
                                : "font-semibold text-primary"
                            }
                          >
                            {row.valueA}
                          </p>
                          {row.subA ? (
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {row.subA}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p
                            className={
                              row.valueB === "Data unavailable"
                                ? "text-muted-foreground"
                                : "font-semibold text-primary"
                            }
                          >
                            {row.valueB}
                          </p>
                          {row.subB ? (
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {row.subB}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile 2-Column Focus Comparison (Zero Horizontal Overflow) */}
          <div className="space-y-4 md:hidden">
            <div className="grid grid-cols-2 gap-2.5">
              {[localityA, localityB].map((loc) => (
                <div
                  key={loc.canonicalKey}
                  className="rounded-xl border border-border bg-surface p-3 shadow-subtle"
                >
                  <p className="truncate text-[10px] font-bold uppercase tracking-wide text-accent">
                    {loc.cityName}
                  </p>
                  <Link
                    href={loc.href}
                    className="mt-0.5 block truncate font-display text-sm font-bold text-primary"
                  >
                    {loc.localityName}
                  </Link>
                  <Link
                    href={loc.href}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-accent"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>

            {groupedSections.map((sec) => (
              <Card key={sec.key} className="overflow-hidden border-border bg-surface shadow-subtle">
                <CardHeader className="border-b border-border bg-section px-4 py-2.5">
                  <CardTitle className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                    {sec.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border/70 p-0">
                  {sec.rows.map((row) => (
                    <div key={row.id} className="space-y-1.5 px-3.5 py-3">
                      <p className="text-[11px] font-bold text-muted-foreground">
                        {row.label}
                      </p>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="min-w-0">
                          <p
                            className={
                              row.valueA === "Data unavailable"
                                ? "text-muted-foreground"
                                : "font-semibold text-primary"
                            }
                          >
                            {row.valueA}
                          </p>
                          {row.subA ? (
                            <p className="mt-0.5 text-[10px] text-muted-foreground">
                              {row.subA}
                            </p>
                          ) : null}
                        </div>
                        <div className="min-w-0 border-l border-border/60 pl-3">
                          <p
                            className={
                              row.valueB === "Data unavailable"
                                ? "text-muted-foreground"
                                : "font-semibold text-primary"
                            }
                          >
                            {row.valueB}
                          </p>
                          {row.subB ? (
                            <p className="mt-0.5 text-[10px] text-muted-foreground">
                              {row.subB}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="space-y-4 p-8 text-center">
            <Scale className="mx-auto h-8 w-8 text-accent" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-foreground">
                Select Two Localities to Compare
              </h2>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
                Pick Locality A and Locality B above, or jump straight into a sample
                live comparison across Bengaluru or NCR corridors.
              </p>
            </div>
            {availableLocalities.length >= 2 ? (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Button asChild variant="accent" size="sm" className="text-xs font-semibold">
                  <Link
                    href={`/localities/compare?a=${encodeURIComponent(
                      availableLocalities[0]!.canonicalKey
                    )}&b=${encodeURIComponent(availableLocalities[1]!.canonicalKey)}`}
                  >
                    Compare {availableLocalities[0]!.localityName} vs{" "}
                    {availableLocalities[1]!.localityName}
                  </Link>
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
