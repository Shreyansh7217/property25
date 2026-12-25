import * as React from "react";
import {
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import { isRecurringLeaseOrRentListing } from "@/lib/marketplace/category-capabilities";
import { cn } from "@/lib/utils/cn";
import type { TransactionTypeValue } from "@/validations/search";

export interface PriceDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
  amountInr: number;
  transactionType?: TransactionTypeValue;
  listingPurposeCode?: string | null;
  pricePerSqft?: number | null;
  areaBasisLabel?: string | null;
  maintenanceMonthly?: number | null;
  isNegotiable?: boolean;
  size?: "sm" | "md" | "list" | "lg";
  align?: "left" | "right" | "responsive-right";
}

/**
 * Displays Indian real estate pricing in Crore/Lakh/Monthly Lease notation
 * using Manrope display typography with tabular numerals in Deep Slate.
 * Correctly distinguishes outright sale prices from monthly residential rentals
 * and commercial/land leases, and never presents missing/zero prices as ₹0.
 */
export function PriceDisplay({
  amountInr,
  transactionType = "BUY",
  listingPurposeCode,
  pricePerSqft,
  areaBasisLabel,
  maintenanceMonthly,
  isNegotiable = false,
  size = "md",
  align = "left",
  className,
  ...props
}: PriceDisplayProps) {
  const hasPrice = Number.isFinite(amountInr) && amountInr > 0;
  const formatted = formatIndianPrice(hasPrice ? amountInr : 0);
  const perSqftLabel = formatPricePerSqft(pricePerSqft);
  const isRental = isRecurringLeaseOrRentListing({
    transactionType,
    listingPurposeCode,
  });

  return (
    <div
      className={cn(
        "flex flex-col gap-0.5",
        align === "right" && "items-end text-right",
        align === "responsive-right" && "md:items-end md:text-right",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "flex flex-wrap items-baseline gap-1.5",
          align === "right" && "justify-end",
          align === "responsive-right" && "md:justify-end"
        )}
      >
        <span
          title={hasPrice ? formatted.fullFormatted : "Price on Request"}
          className={cn(
            "lsf-price-figure font-display font-extrabold leading-none tracking-[-0.025em] text-foreground tabular-nums",
            size === "sm" && "text-[17px]",
            size === "md" && "text-[20px] sm:text-[22px]",
            size === "list" && "text-[22px] sm:text-[24px]",
            size === "lg" && "text-2xl sm:text-[30px]"
          )}
        >
          {hasPrice ? formatted.compactFormatted : "Price on Request"}
        </span>

        {isRental && hasPrice ? (
          <span className="text-xs font-semibold text-slate-blue-700">
            / month
          </span>
        ) : null}

        {isNegotiable && hasPrice ? (
          <span className="rounded-md border border-border/80 bg-warm px-1.5 py-0.5 text-[11px] font-semibold text-slate-blue-700">
            Negotiable
          </span>
        ) : null}
      </div>

      {hasPrice && perSqftLabel ? (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {isRental ? `${perSqftLabel} / mo` : perSqftLabel}
          {areaBasisLabel ? ` · ${areaBasisLabel}` : ""}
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
