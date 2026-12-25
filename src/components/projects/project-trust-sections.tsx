"use client";

import * as React from "react";
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Layers,
  Maximize2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  ProjectAmenityItemDto,
  ProjectDocumentItemDto,
} from "@/modules/discovery/service";
import type { PossessionStatusValue } from "@/validations/search";

export interface ProjectSectionLink {
  id: string;
  label: string;
}

/**
 * Sticky Horizontal Section Navigation Bar (Property25 Phase 21)
 * Dynamically renders only sections backed by real project data and highlights
 * the active section in Burgundy Prime (#6B0F29) via IntersectionObserver.
 */
export function ProjectSectionNav({
  sections,
}: {
  sections: readonly ProjectSectionLink[];
}) {
  const [activeId, setActiveId] = React.useState(sections[0]?.id ?? "");

  React.useEffect(() => {
    if (sections.length === 0) return;
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-120px 0px -65% 0px", threshold: 0.01 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  if (sections.length < 2) return null;

  return (
    <nav
      aria-label="Project page sections"
      className="sticky top-[var(--public-header-offset,68px)] z-30 -mx-4 border-y border-border bg-surface/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
    >
      <div className="no-scrollbar mx-auto flex max-w-[1360px] items-center gap-1 overflow-x-auto py-2.5">
        {sections.map((section) => {
          const isActive = activeId === section.id;
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={() => setActiveId(section.id)}
              className={`shrink-0 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-white shadow-sm"
                  : "text-foreground/80 hover:bg-warm/65 hover:text-foreground"
              }`}
            >
              {section.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

function formatMonthYear(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

function formatDateIndia(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

const POSSESSION_LABELS: Record<PossessionStatusValue, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

/**
 * Compact Architectural Project Overview Grid (Property25 Phase 21)
 * Strictly renders only documented fields — never inserts placeholder guesses.
 */
export function ProjectOverviewGrid({
  possessionStatus,
  totalTowers,
  totalUnits,
  totalAreaAcres,
  launchDate,
  possessionDate,
  bhkConfigs,
  updatedAt,
}: {
  possessionStatus: PossessionStatusValue;
  totalTowers?: number | null;
  totalUnits?: number | null;
  totalAreaAcres?: number | null;
  launchDate?: string | null;
  possessionDate?: string | null;
  bhkConfigs?: readonly number[];
  updatedAt?: string | null;
}) {
  const items: Array<{ label: string; value: string; icon: React.ReactNode }> = [
    {
      label: "Possession Stage",
      value: POSSESSION_LABELS[possessionStatus],
      icon: <Clock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    },
  ];

  if (bhkConfigs && bhkConfigs.length > 0) {
    items.push({
      label: "Published Configurations",
      value: bhkConfigs.map((b) => `${b} BHK`).join(", "),
      icon: <Sparkles className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  if (totalTowers) {
    items.push({
      label: "Towers / Blocks",
      value: `${totalTowers} ${totalTowers === 1 ? "Tower" : "Towers"}`,
      icon: <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  if (totalUnits) {
    items.push({
      label: "Total Residences",
      value: `${totalUnits.toLocaleString("en-IN")} Units`,
      icon: <Layers className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  if (totalAreaAcres) {
    items.push({
      label: "Project Land Area",
      value: `${totalAreaAcres} Acres`,
      icon: <Maximize2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  const launchLabel = formatMonthYear(launchDate);
  if (launchLabel) {
    items.push({
      label: "Launch Date",
      value: launchLabel,
      icon: <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  const possessionLabel = formatMonthYear(possessionDate);
  if (possessionLabel) {
    items.push({
      label:
        possessionStatus === "READY_TO_MOVE"
          ? "Completion Date"
          : "Estimated Possession",
      value: possessionLabel,
      icon: <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }
  const updatedLabel = formatDateIndia(updatedAt);
  if (updatedLabel) {
    items.push({
      label: "Record Updated",
      value: updatedLabel,
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />,
    });
  }

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-border/80 bg-warm/45 p-3.5"
        >
          <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {item.icon}
            <span className="truncate">{item.label}</span>
          </dt>
          <dd className="mt-1.5 font-display text-sm font-bold text-foreground tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Project Amenities Section (Property25 Phase 21)
 * Renders ONLY genuine recorded amenities; returns null if none are stored.
 */
export function ProjectAmenitiesSection({
  projectName,
  amenities,
}: {
  projectName: string;
  amenities: readonly ProjectAmenityItemDto[];
}) {
  const [expanded, setExpanded] = React.useState(false);

  if (amenities.length === 0) return null;

  const limit = 8;
  const visible = expanded ? amenities : amenities.slice(0, limit);

  return (
    <section id="amenities" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Documented Amenities &amp; Lifestyle Facilities
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Amenities recorded across published residences in {projectName}.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold tabular-nums">
              {amenities.length} Recorded
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((amenity) => (
              <li
                key={amenity.code}
                className="flex items-center gap-2.5 rounded-[10px] border border-border/80 bg-warm/40 px-3.5 py-2.5 text-xs font-medium text-foreground"
              >
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span className="truncate">{amenity.name}</span>
              </li>
            ))}
          </ul>

          {amenities.length > limit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpanded((prev) => !prev)}
              className="rounded-[8px] border-border text-xs font-semibold text-foreground"
            >
              {expanded
                ? "Show Fewer Amenities"
                : `Show All ${amenities.length} Amenities`}
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}

/**
 * Construction Status & Timeline Section (Property25 Phase 21)
 * Strictly factual — NEVER fabricates completion percentages or unverified milestones.
 */
export function ProjectConstructionSection({
  projectName,
  possessionStatus,
  launchDate,
  possessionDate,
  updatedAt,
}: {
  projectName: string;
  possessionStatus: PossessionStatusValue;
  launchDate?: string | null;
  possessionDate?: string | null;
  updatedAt?: string | null;
}) {
  const launchLabel = formatMonthYear(launchDate);
  const possessionLabel = formatMonthYear(possessionDate);
  const updatedLabel = formatDateIndia(updatedAt);

  const stageSummary =
    possessionStatus === "READY_TO_MOVE"
      ? "Project is documented as Ready to Move. Buyers should confirm Occupancy Certificate (OC) and handover readiness directly with the developer."
      : possessionStatus === "NEW_LAUNCH"
        ? "Project is documented as a New Launch. Review RERA commencement milestones and possession timelines before booking."
        : "Project is documented as Under Construction. Possession timeline reflects developer-stated estimates and may be updated on the state RERA portal.";

  return (
    <section id="construction" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Construction Status &amp; Timeline
            </CardTitle>
            <Badge
              variant={
                possessionStatus === "READY_TO_MOVE"
                  ? "success"
                  : possessionStatus === "NEW_LAUNCH"
                    ? "accent"
                    : "secondary"
              }
              className="text-xs font-semibold"
            >
              {POSSESSION_LABELS[possessionStatus]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-foreground/85">{stageSummary}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/80 bg-warm/45 p-3.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Documented Stage
              </span>
              <span className="mt-1 block font-display text-sm font-bold text-foreground">
                {POSSESSION_LABELS[possessionStatus]}
              </span>
            </div>

            {launchLabel ? (
              <div className="rounded-xl border border-border/80 bg-warm/45 p-3.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Launch Milestone
                </span>
                <span className="mt-1 block font-display text-sm font-bold text-foreground">
                  {launchLabel}
                </span>
              </div>
            ) : null}

            <div className="rounded-xl border border-border/80 bg-warm/45 p-3.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {possessionStatus === "READY_TO_MOVE"
                  ? "Handover Status"
                  : "Estimated Possession"}
              </span>
              <span className="mt-1 block font-display text-sm font-bold text-foreground">
                {possessionLabel ??
                  (possessionStatus === "READY_TO_MOVE"
                    ? "Ready for Possession"
                    : "Timeline on Request")}
              </span>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-border/80 bg-section/60 px-3.5 py-2.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span>
              Status reflects published project metadata for {projectName}.
              {updatedLabel ? ` Record last updated ${updatedLabel}.` : ""}{" "}
              Percentage construction progress is intentionally omitted unless backed by verified quarterly RERA filings.
            </span>
          </p>
        </CardContent>
      </Card>
    </section>
  );
}

const STATE_RERA_PORTALS: Record<
  string,
  { authority: string; portalUrl: string }
> = {
  karnataka: {
    authority: "Karnataka Real Estate Regulatory Authority (K-RERA)",
    portalUrl: "https://rera.karnataka.gov.in/",
  },
  maharashtra: {
    authority: "Maharashtra Real Estate Regulatory Authority (MahaRERA)",
    portalUrl: "https://maharera.maharashtra.gov.in/",
  },
  telangana: {
    authority: "Telangana State RERA (TG RERA)",
    portalUrl: "https://rera.telangana.gov.in/",
  },
  "tamil nadu": {
    authority: "Tamil Nadu Real Estate Regulatory Authority (TNRERA)",
    portalUrl: "https://rera.tn.gov.in/",
  },
  haryana: {
    authority: "Haryana Real Estate Regulatory Authority (HARERA)",
    portalUrl: "https://haryanarera.gov.in/",
  },
  "uttar pradesh": {
    authority: "Uttar Pradesh RERA (UP RERA)",
    portalUrl: "https://www.up-rera.in/",
  },
  delhi: {
    authority: "Real Estate Regulatory Authority, NCT of Delhi",
    portalUrl: "https://rera.delhi.gov.in/",
  },
  gujarat: {
    authority: "Gujarat Real Estate Regulatory Authority (GujRERA)",
    portalUrl: "https://gujrera.gujarat.gov.in/",
  },
  rajasthan: {
    authority: "Rajasthan Real Estate Regulatory Authority (RERA Rajasthan)",
    portalUrl: "https://rera.rajasthan.gov.in/",
  },
  "west bengal": {
    authority: "West Bengal Real Estate Regulatory Authority (WBRERA)",
    portalUrl: "https://rera.wb.gov.in/",
  },
  kerala: {
    authority: "Kerala Real Estate Regulatory Authority (K-RERA)",
    portalUrl: "https://rera.kerala.gov.in/",
  },
  punjab: {
    authority: "Punjab Real Estate Regulatory Authority (RERA Punjab)",
    portalUrl: "https://rera.punjab.gov.in/",
  },
  "madhya pradesh": {
    authority: "Madhya Pradesh RERA (MP RERA)",
    portalUrl: "https://rera.mp.gov.in/",
  },
};

/**
 * Authoritative RERA & Regulatory Disclosure Panel (Property25 Phase 21)
 * - Clearly distinguishes developer-provided RERA IDs from official portal verification.
 * - Never fabricates "RERA Verified" claims or unverified deep links.
 */
export function ProjectReraSection({
  projectName,
  reraRegistrationNo,
  stateName,
  developerReraNo,
}: {
  projectName: string;
  reraRegistrationNo?: string | null;
  stateName?: string | null;
  developerReraNo?: string | null;
}) {
  const [copied, setCopied] = React.useState(false);
  const stateKey = (stateName ?? "").trim().toLowerCase();
  const statePortal = STATE_RERA_PORTALS[stateKey] ?? null;

  const handleCopy = async () => {
    if (!reraRegistrationNo || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(reraRegistrationNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write unavailable in headless/non-HTTPS environment
    }
  };

  return (
    <section id="rera" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                RERA &amp; Regulatory Information
              </CardTitle>
            </div>
            {reraRegistrationNo ? (
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50/75 text-[11px] font-semibold text-emerald-800"
              >
                RERA Registration Recorded
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[11px] font-medium text-muted-foreground">
                Pending Disclosure
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          {reraRegistrationNo ? (
            <>
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-warm/60 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Project RERA Registration Number (Provided by Developer)
                  </span>
                  <p className="mt-1 break-all font-mono text-sm font-bold text-foreground sm:text-base">
                    {reraRegistrationNo}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="w-fit shrink-0 gap-1.5 rounded-[8px] border-border bg-surface text-xs font-semibold text-foreground"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>Copy RERA ID</span>
                    </>
                  )}
                </Button>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                {statePortal ? (
                  <div className="rounded-xl border border-border/80 bg-warm/35 p-3.5">
                    <dt className="font-semibold uppercase tracking-wide text-muted-foreground">
                      State Regulatory Authority
                    </dt>
                    <dd className="mt-1 font-medium text-foreground">
                      {statePortal.authority}
                    </dd>
                  </div>
                ) : stateName ? (
                  <div className="rounded-xl border border-border/80 bg-warm/35 p-3.5">
                    <dt className="font-semibold uppercase tracking-wide text-muted-foreground">
                      State Jurisdiction
                    </dt>
                    <dd className="mt-1 font-medium text-foreground">{stateName} RERA</dd>
                  </div>
                ) : null}

                {developerReraNo ? (
                  <div className="rounded-xl border border-border/80 bg-warm/35 p-3.5">
                    <dt className="font-semibold uppercase tracking-wide text-muted-foreground">
                      Developer RERA Reference
                    </dt>
                    <dd className="mt-1 break-all font-mono font-medium text-slate-blue-700">
                      {developerReraNo}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-section/60 p-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center">
                <p className="leading-relaxed">
                  Registration number is published from developer records for{" "}
                  {projectName}. Buyers should independently verify current RERA validity, sanctioned plans, and quarterly progress on the official state RERA portal.
                </p>
                {statePortal ? (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-fit shrink-0 gap-1.5 rounded-[8px] border-border bg-surface text-xs font-semibold text-foreground"
                  >
                    <a
                      href={statePortal.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Official State RERA Portal</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-border/80 bg-warm/45 p-4 text-xs leading-relaxed text-muted-foreground">
              <p className="font-semibold text-foreground">
                RERA registration details have not yet been published on this page.
              </p>
              <p className="mt-1">
                Before entering into any booking or financial commitment for{" "}
                {projectName}, verify applicability and statutory registration numbers directly with the developer and the applicable State RERA authority.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

/**
 * Project Documents & Brochures Section (Property25 Phase 21)
 * Strictly displays only genuine approved public documents; returns null if none exist.
 */
export function ProjectDocumentsSection({
  documents,
}: {
  documents: readonly ProjectDocumentItemDto[];
}) {
  if (documents.length === 0) return null;

  return (
    <section id="documents" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
            Project Documents &amp; Brochures
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
          {documents.map((doc) => (
            <a
              key={doc.id}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-warm/45 p-4 transition-colors hover:border-border-strong hover:bg-surface"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                    {doc.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{doc.typeLabel}</p>
                </div>
              </div>
              <ExternalLink
                className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
