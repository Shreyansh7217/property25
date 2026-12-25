import * as React from "react";
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Clock,
  Compass,
  LandPlot,
  Layers,
  Maximize2,
  Sofa,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type SpecificationIconKey =
  | "bedrooms"
  | "bathrooms"
  | "area"
  | "plot"
  | "furnishing"
  | "floor"
  | "parking"
  | "age"
  | "facing"
  | "commercial";

export interface PropertySpecItem {
  key: string;
  label: string;
  value: string | number | null | undefined;
  icon?: SpecificationIconKey;
  /** Restrict item visibility to specific asset categories */
  categories?: readonly ("RESIDENTIAL" | "COMMERCIAL" | "PLOTS_LAND" | "PG")[];
}

const SPEC_ICON_MAP: Record<SpecificationIconKey, React.ComponentType<{ className?: string }>> = {
  bedrooms: BedDouble,
  bathrooms: Bath,
  area: Maximize2,
  plot: LandPlot,
  furnishing: Sofa,
  floor: Layers,
  parking: Car,
  age: Clock,
  facing: Compass,
  commercial: Building2,
};

export interface PropertySpecificationProps {
  label: string;
  value: string | number;
  icon?: SpecificationIconKey;
  variant?: "compact" | "detail";
  className?: string;
}

export function PropertySpecification({
  label,
  value,
  icon = "area",
  variant = "compact",
  className,
}: PropertySpecificationProps) {
  const Icon = SPEC_ICON_MAP[icon];

  if (variant === "detail") {
    return (
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-3 py-2.5",
          className
        )}
      >
        <Icon className="mt-0.5 size-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <div className="min-w-0">
          <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">
            {value}
          </dd>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground",
        className
      )}
    >
      <Icon className="size-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      <span className="truncate tabular-nums">{value}</span>
    </div>
  );
}

export interface PropertySpecificationListProps {
  items: readonly PropertySpecItem[];
  category?: "RESIDENTIAL" | "COMMERCIAL" | "PLOTS_LAND" | "PG";
  variant?: "compact" | "detail";
  maxCompactItems?: number;
  className?: string;
}

/**
 * Category-aware specification list that gracefully omits null/undefined/empty values
 * and filters out irrelevant metrics (e.g. residential BHK on Commercial or Plot listings).
 */
export function PropertySpecificationList({
  items,
  category = "RESIDENTIAL",
  variant = "compact",
  maxCompactItems = 4,
  className,
}: PropertySpecificationListProps) {
  const validItems = items.filter((item) => {
    if (item.value === null || item.value === undefined || item.value === "") return false;
    if (typeof item.value === "number" && item.value <= 0) return false;
    if (item.categories && !item.categories.includes(category)) return false;
    // Hard safeguard: never render bedroom specs on Commercial or Plot/Land listings
    if (
      item.icon === "bedrooms" &&
      (category === "COMMERCIAL" || category === "PLOTS_LAND")
    ) {
      return false;
    }
    return true;
  });

  const visibleItems =
    variant === "compact" ? validItems.slice(0, maxCompactItems) : validItems;

  if (visibleItems.length === 0) return null;

  if (variant === "detail") {
    return (
      <dl
        className={cn(
          "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4",
          className
        )}
      >
        {visibleItems.map((item) => (
          <PropertySpecification
            key={item.key}
            label={item.label}
            value={item.value as string | number}
            icon={item.icon}
            variant="detail"
          />
        ))}
      </dl>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3.5 gap-y-1.5",
        className
      )}
    >
      {visibleItems.map((item) => (
        <PropertySpecification
          key={item.key}
          label={item.label}
          value={item.value as string | number}
          icon={item.icon}
          variant="compact"
        />
      ))}
    </div>
  );
}
