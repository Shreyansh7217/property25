import * as React from "react";
import {
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { TransactionTypeValue } from "@/validations/search";

export interface PriceDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
  amountInr: number;
  transactionType?: TransactionTypeValue;
  pricePerSqft?: number | null;
  maintenanceMonthly?: number | null;
  isNegotiable?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Displays Indian real estate pricing in Crore/Lakh/Monthly notation
 * using Manrope architectural display typography with tabular numerals
 * and optional price-per-sq.ft. / maintenance breakdown.
 */
export function PriceDisplay({
  amountInr,
  transactionType = "BUY",
  pricePerSqft,
  maintenanceMonthly,
  isNegotiable = false,
  size = "md",
  className,
  ...props
}: PriceDisplayProps) {
  const formatted = formatIndianPrice(amountInr);
  const perSqftLabel = formatPricePerSqft(pricePerSqft);
  const isRental = transactionType === "RENT" || transactionType === "PG";

  return (
    <div className={cn("flex flex-col gap-0.5", className)} {...props}>
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span
          title={formatted.fullFormatted}
          className={cn(
            "lsf-price-figure leading-none",
            size === "sm" && "text-[17px]",
            size === "md" && "text-xl sm:text-[22px]",
            size === "lg" && "text-2xl sm:text-[30px]"
          )}
        >
          {formatted.compactFormatted}
        </span>

        {isRental && amountInr > 0 ? (
          <span className="text-xs font-medium text-muted-foreground">
            / month
          </span>
        ) : null}

        {isNegotiable ? (
          <span className="rounded bg-section px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            Negotiable
          </span>
        ) : null}
      </div>

      {!isRental && perSqftLabel ? (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {perSqftLabel}
        </span>
      ) : null}

      {isRental && maintenanceMonthly && maintenanceMonthly > 0 ? (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          + {formatIndianPrice(maintenanceMonthly).fullFormatted}/mo maintenance
        </span>
      ) : null}
    </div>
  );
}
