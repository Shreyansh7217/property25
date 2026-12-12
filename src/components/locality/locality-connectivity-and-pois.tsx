"use client";

import * as React from "react";
import {
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Info,
  ShoppingBag,
  TrainFront,
} from "lucide-react";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

type PoiTabKey = LocalityPoiItemDto["category"];

const TAB_DEFINITIONS: Array<{
  key: PoiTabKey;
  label: string;
  emptyNote: string;
  icon: React.ReactNode;
}> = [
  {
    key: "TRANSIT",
    label: "Public Transport",
    emptyNote:
      "Verified metro stations, railway hubs, and road transit routing require a licensed transport/places provider. Station names and commute times are never estimated or fabricated.",
    icon: <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  {
    key: "SCHOOL",
    label: "Schools",
    emptyNote:
      "Verified nearby schools will display here once a licensed public places provider is connected. Academic ratings, fees, and admission details are never invented.",
    icon: <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  {
    key: "HOSPITAL",
    label: "Hospitals",
    emptyNote:
      "Verified healthcare facilities require a connected places provider. Emergency availability, open-now status, and clinical ratings are never fabricated.",
    icon: <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  {
    key: "SHOPPING_PARK",
    label: "Shopping & Parks",
    emptyNote:
      "Verified parks, supermarkets, and public conveniences will populate once a licensed POI feed is active.",
    icon: <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />,
  },
];

function formatDistanceBasis(
  basis: LocalityPoiItemDto["distanceBasis"]
): string {
  if (basis === "ROAD") return "Road distance";
  if (basis === "WALKING") return "Walking distance";
  return "Straight-line distance";
}

/**
 * Connectivity & Nearby Facilities Explorer (UI-14 Phases 20–25)
 * - Displays strictly verified sourced transit, schools, hospitals, and daily conveniences.
 * - Explicitly distinguishes straight-line vs road/walking distance and operational vs announced transit.
 * - Never invents commute times, school rankings, hospital ratings, or neighborhood safety scores.
 */
export function LocalityConnectivitySection({
  localityName,
  cityName,
  providerConfigured,
  items,
}: {
  localityName: string;
  cityName: string;
  providerConfigured: boolean;
  items: readonly LocalityPoiItemDto[];
}) {
  const [activeTab, setActiveTab] = React.useState<PoiTabKey>("TRANSIT");

  const activeDef =
    TAB_DEFINITIONS.find((t) => t.key === activeTab) ?? TAB_DEFINITIONS[0]!;
  const tabItems = items.filter((item) => item.category === activeTab);

  return (
    <section id="connectivity" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Connectivity &amp; Nearby Facilities — {localityName}
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Public transport, schools, hospitals, and daily conveniences around{" "}
                {localityName}, {cityName}.
              </p>
            </div>
            <Badge variant="outline" className="text-[11px] font-medium">
              {providerConfigured ? "Provider Connected" : "POI Feed Not Connected"}
            </Badge>
          </div>

          <div
            role="tablist"
            aria-label="Nearby facility categories"
            className="mt-3 flex flex-wrap gap-2"
          >
            {TAB_DEFINITIONS.map((tab) => {
              const count = items.filter((i) => i.category === tab.key).length;
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                    isSelected
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-primary hover:border-slate-300"
                  )}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {count > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-surface text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {tabItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {tabItems.map((poi) => (
                <div
                  key={poi.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-section/50 p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-primary">
                        {poi.name}
                      </p>
                      {poi.operationalStatus ? (
                        <Badge variant="outline" className="text-[10px]">
                          {poi.operationalStatus.replaceAll("_", " ")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {poi.subCategory} · {poi.addressLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-primary">
                      {poi.distanceKm != null ? (
                        <span>
                          {poi.distanceKm.toFixed(1)} km (
                          {formatDistanceBasis(poi.distanceBasis)})
                        </span>
                      ) : null}
                      {poi.travelMinutes != null && poi.travelMode ? (
                        <span className="text-muted-foreground">
                          · ~{poi.travelMinutes} min ({poi.travelMode.toLowerCase()})
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Source: {poi.sourceAttribution}
                    </p>
                  </div>

                  {poi.latitude != null && poi.longitude != null ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                        String(poi.latitude)
                      )}&mlon=${encodeURIComponent(String(poi.longitude))}#map=15/${encodeURIComponent(
                        String(poi.latitude)
                      )}/${encodeURIComponent(String(poi.longitude))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${poi.name} on map`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent hover:border-accent"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-section/60 p-4 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-primary">
                  {activeDef.label} data is currently unavailable for {localityName}
                </p>
                <p>{activeDef.emptyNote}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
