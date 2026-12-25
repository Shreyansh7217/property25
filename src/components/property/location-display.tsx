import * as React from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { LocationSummary } from "@/types";

export interface LocationDisplayProps
  extends React.HTMLAttributes<HTMLDivElement> {
  location: Pick<
    LocationSummary,
    "locality" | "subLocality" | "city" | "state" | "pincode"
  >;
  showPincode?: boolean;
  compact?: boolean;
}

/**
 * Displays structured locality, sub-locality, and city hierarchy for Indian listings.
 */
export function LocationDisplay({
  location,
  showPincode = false,
  compact = false,
  className,
  ...props
}: LocationDisplayProps) {
  const parts = [
    location.subLocality,
    location.locality,
    location.city,
    !compact ? location.state : null,
  ].filter(Boolean);

  const label = parts.join(", ");

  return (
    <div
      className={cn(
        "inline-flex min-w-0 max-w-full gap-1.5 text-[13px] text-muted-foreground",
        compact ? "items-center" : "items-start",
        className
      )}
      {...props}
    >
      <MapPin
        className={cn(
          "h-3.5 w-3.5 shrink-0 text-slate-blue-700",
          !compact && "mt-0.5"
        )}
        aria-hidden="true"
      />
      <span className={compact ? "min-w-0 truncate" : "min-w-0 break-words"}>
        {label}
        {showPincode && location.pincode ? ` - ${location.pincode}` : ""}
      </span>
    </div>
  );
}
