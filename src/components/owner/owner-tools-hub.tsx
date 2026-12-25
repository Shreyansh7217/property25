"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calculator,
  Compass,
  FileSpreadsheet,
  Home,
  Info,
  Percent,
  Ruler,
  Wallet,
} from "lucide-react";
import { buildOwnerToolHref } from "@/components/owner/owner-analytics-helpers";
import { OwnerPageHeader } from "@/components/owner/owner-workspace-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

export interface OwnerToolsHubProps {
  properties: ManagedPropertyRowDto[];
}

interface OwnerToolDescriptor {
  id: string;
  name: string;
  description: string;
  href: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  supportsPropertyPrefill: boolean;
}

const OWNER_TOOLS: OwnerToolDescriptor[] = [
  {
    id: "rental-yield",
    name: "Rental Yield Calculator",
    description:
      "Estimate gross vs. net annual rental yield using your asking price, expected monthly rent, maintenance, vacancy, and municipal tax assumptions.",
    href: "/resources/rental-yield-calculator",
    category: "Return Estimates",
    icon: Percent,
    supportsPropertyPrefill: true,
  },
  {
    id: "emi-calculator",
    name: "Home Loan EMI Calculator",
    description:
      "Preview monthly home loan repayments, total interest, and prepayment savings that prospective buyers see when evaluating your asking price.",
    href: "/resources/emi-calculator",
    category: "Buyer Financing",
    icon: Calculator,
    supportsPropertyPrefill: true,
  },
  {
    id: "area-converter",
    name: "Land Area Converter",
    description:
      "Convert accurately between Sq.Ft., Sq.M., Gaj, Acres, Hectares, Guntha, Cent, Marla, Kanal, and verified regional Bigha / Katha units.",
    href: "/resources/area-converter",
    category: "Area & Plots",
    icon: Ruler,
    supportsPropertyPrefill: true,
  },
  {
    id: "affordability",
    name: "Buyer Affordability Calculator",
    description:
      "Understand typical household income and loan eligibility thresholds aligned with your property price bracket.",
    href: "/resources/affordability-calculator",
    category: "Buyer Financing",
    icon: Home,
    supportsPropertyPrefill: true,
  },
  {
    id: "stamp-duty",
    name: "Stamp Duty & Registration",
    description:
      "Review state-wise stamp duty and registration fee estimates across major Indian states before buyer negotiations.",
    href: "/resources/stamp-duty-calculator",
    category: "Transaction Costs",
    icon: FileSpreadsheet,
    supportsPropertyPrefill: true,
  },
  {
    id: "buying-cost",
    name: "Total Buying Cost Estimator",
    description:
      "Break down upfront down payment, stamp duty, registration, and ancillary transaction charges transparently for buyers.",
    href: "/resources/buying-cost-calculator",
    category: "Transaction Costs",
    icon: Wallet,
    supportsPropertyPrefill: true,
  },
];

export function OwnerToolsHub({ properties }: OwnerToolsHubProps) {
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string>(
    properties[0]?.id ?? "NONE"
  );

  const selectedProperty = React.useMemo(
    () =>
      selectedPropertyId !== "NONE"
        ? properties.find((p) => p.id === selectedPropertyId) ?? null
        : null,
    [properties, selectedPropertyId]
  );

  const isRental =
    selectedProperty?.purposeCode === "RENT" ||
    selectedProperty?.purposeCode === "LEASE";

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Unified Owner Page Header */}
      <OwnerPageHeader
        eyebrow="Property Owner Utilities"
        title="Property tools"
        description="Use Property25's verified Indian real estate calculators with optional one-click prefill from your listed properties."
        badges={
          <Badge variant="outline" className="border-border bg-surface text-[11px] font-semibold">
            {OWNER_TOOLS.length} verified calculators
          </Badge>
        }
        actions={
          properties.length > 0 ? (
            <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-[280px]">
              <label
                htmlFor="owner-tools-property-select"
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
              >
                Optional Property Prefill
              </label>
              <select
                id="owner-tools-property-select"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="NONE">Start with blank calculator inputs</option>
                {properties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.title} ({prop.locality})
                  </option>
                ))}
              </select>
            </div>
          ) : undefined
        }
      />

      {/* Active Property Prefill Context Bar */}
      {selectedProperty ? (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-4 shadow-subtle sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                Prefilling from: {selectedProperty.title}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {selectedProperty.locality}, {selectedProperty.city}
                {selectedProperty.price > 0
                  ? ` · ${formatIndianPrice(selectedProperty.price).compactFormatted}${isRental ? " / mo" : " asking price"}`
                  : ""}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground sm:max-w-xs sm:text-right">
            Calculator runs do not alter your saved listing details or record earned income.
          </p>
        </section>
      ) : null}

      {/* 3-Column Premium Property Tool Cards */}
      <section
        aria-label="Available property owner tools"
        className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
      >
        {OWNER_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const href = tool.supportsPropertyPrefill
            ? buildOwnerToolHref(tool.href, selectedProperty)
            : tool.href;

          return (
            <Card
              key={tool.id}
              className="flex flex-col justify-between border-border bg-surface shadow-subtle transition-[border-color,box-shadow] duration-150 hover:border-primary/35 hover:shadow-card"
            >
              <CardContent className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-border bg-background text-[10px] font-semibold text-slate-blue-700"
                    >
                      {tool.category}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-foreground">
                      {tool.name}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <Button
                  asChild
                  variant="outline"
                  className="h-11 w-full justify-between rounded-xl border-border bg-background/60 px-4 text-xs font-semibold text-foreground hover:border-primary/40 hover:bg-primary hover:text-primary-foreground sm:h-10"
                >
                  <Link href={href}>
                    <span>
                      {selectedProperty ? "Open with Property Price" : "Open Tool"}
                    </span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Honest Financial & Property Valuation Boundaries Notice */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-slate-blue-700">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1 text-xs">
            <h2 className="font-display text-sm font-bold text-foreground">
              Automated Property Valuation &amp; Calculation Disclosures
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              All calculators above produce illustrative estimates based strictly on user-entered assumptions and standard Indian real estate formulas. Automated AI property valuation (AVM) is not currently active on Property25 — always consult a registered valuer or local circle-rate schedule for formal property appraisals.
            </p>
            <p className="inline-flex items-center gap-1.5 pt-1 text-[11px] font-medium text-slate-blue-700">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Asking prices and estimated rental yields are planning figures, not verified earned income.
              </span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
