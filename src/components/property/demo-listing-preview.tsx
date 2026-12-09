"use client";

import * as React from "react";
import { Eye, EyeOff, Info, LayoutGrid, List } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ISOLATED_SAMPLE_PROPERTY_CARDS } from "@/lib/constants/media-assets";
import { cn } from "@/lib/utils/cn";

export interface DemoListingPreviewPanelProps {
  viewMode?: "grid" | "list";
}

/**
 * Isolated opt-in Demo Card Preview toggle for non-production / preview inspections.
 * - Strictly separate from real PostgreSQL property feeds.
 * - Renders 6 deterministic fixtures (Apartment, Villa, House, Commercial Office, Plot, PG)
 *   in either Grid or Horizontal List variants.
 * - Every card renders an unmistakable "SAMPLE / DEMO PREVIEW" pill and omits enquiry/save mutations.
 * - Disabled automatically in production builds unless NEXT_PUBLIC_ENABLE_DEMO_PREVIEW="true".
 */
export function DemoListingPreviewPanel({
  viewMode: initialViewMode = "grid",
}: DemoListingPreviewPanelProps) {
  const [open, setOpen] = React.useState(false);
  const [demoView, setDemoView] = React.useState<"grid" | "list">(initialViewMode);

  React.useEffect(() => {
    setDemoView(initialViewMode);
  }, [initialViewMode]);

  const allowPreview =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true";

  if (!allowPreview) return null;

  return (
    <div className="mt-5 rounded-xl border border-border bg-surface-muted/50 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent-subtle text-accent">
            <Info className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-foreground">
                Property Card Layout Preview ({ISOLATED_SAMPLE_PROPERTY_CARDS.length} Asset Classes)
              </p>
              <Badge variant="warning" className="text-[10px] font-bold uppercase tracking-wider">
                Sample / Demo Mode
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Inspect Grid & List card proportions for Apartments, Villas, Houses, Offices, Plots & PG without mixing synthetic data into PostgreSQL inventory.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {open ? (
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Demo preview layout switcher">
              <button
                type="button"
                aria-pressed={demoView === "grid"}
                aria-label="Preview Grid Cards"
                onClick={() => setDemoView("grid")}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium",
                  demoView === "grid"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                aria-pressed={demoView === "list"}
                aria-label="Preview List Cards"
                onClick={() => setDemoView("list")}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium",
                  demoView === "list"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            </div>
          ) : null}

          <Button
            type="button"
            variant={open ? "outline" : "accent"}
            size="sm"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="shrink-0"
          >
            {open ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Sample Cards</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview Card Design</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {open ? (
        <div
          className={cn(
            "mt-5 gap-5",
            demoView === "list"
              ? "flex flex-col"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {ISOLATED_SAMPLE_PROPERTY_CARDS.map((property) => (
            <div key={property.id} className="relative">
              <div className="mb-2 flex items-center justify-between rounded-lg border border-warning/30 bg-warning/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-warning">
                <span>Sample / Demo Preview</span>
                <span>Illustrative Only · Not Live Inventory</span>
              </div>
              <PropertyCard
                property={property}
                variant={demoView}
                isDemoPreview
                className="border-warning/30"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
