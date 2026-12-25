import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";

export interface PropertyPriceProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Primary amount in INR (omit when priceOnRequest is true or using range) */
  amountInr?: number | null;
  /** Optional upper bound in INR for multi-configuration projects */
  maxAmountInr?: number | null;
  transactionType?: "SALE" | "RENT" | "PG";
  pricePerSqft?: number | null;
  depositInr?: number | null;
  maintenanceMonthlyInr?: number | null;
  /** Only set true when genuine listing data specifies Price on Request */
  priceOnRequest?: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Composable Indian real estate pricing component consuming src/lib/utils/format.ts.
 * Supports Sale, Monthly Rent, Project Price Ranges, Rate/sq.ft., and Price on Request
 * with crisp tabular numerals and graceful wrapping on narrow mobile viewports.
 */
export function PropertyPrice({
  amountInr,
  maxAmountInr,
  transactionType = "SALE",
  pricePerSqft,
  depositInr,
  maintenanceMonthlyInr,
  priceOnRequest = false,
  size = "md",
  className,
  ...props
}: PropertyPriceProps) {
  const isRental = transactionType === "RENT" || transactionType === "PG";
  const priceSizeClass =
    size === "sm"
      ? "text-lg leading-tight"
      : size === "lg"
        ? "text-2xl sm:text-[30px] leading-tight"
        : "text-xl sm:text-[24px] leading-tight";

  if (priceOnRequest || !amountInr || amountInr <= 0) {
    return (
      <div className={cn("min-w-0", className)} {...props}>
        <span className={cn("font-display font-bold tracking-tight text-foreground", priceSizeClass)}>
          Price on Request
        </span>
      </div>
    );
  }

  const minFormatted = formatIndianPrice(amountInr);
  const maxFormatted =
    maxAmountInr && maxAmountInr > amountInr ? formatIndianPrice(maxAmountInr) : null;
  const perSqftLabel = !isRental ? formatPricePerSqft(pricePerSqft) : null;

  const primaryLabel = maxFormatted
    ? `${minFormatted.compactFormatted} – ${maxFormatted.compactFormatted}`
    : isRental
      ? minFormatted.fullFormatted
      : minFormatted.compactFormatted;

  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)} {...props}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span
          title={
            maxFormatted
              ? `${minFormatted.fullFormatted} to ${maxFormatted.fullFormatted}`
              : minFormatted.fullFormatted
          }
          className={cn(
            "font-display font-extrabold tracking-tight tabular-nums text-foreground",
            priceSizeClass
          )}
        >
          {primaryLabel}
        </span>

        {isRental ? (
          <span className="text-xs font-semibold text-muted-foreground">/ month</span>
        ) : null}

        {perSqftLabel ? (
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {perSqftLabel}
          </span>
        ) : null}
      </div>

      {isRental && (depositInr || maintenanceMonthlyInr) ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
          {depositInr && depositInr > 0 ? (
            <span>Deposit {formatIndianPrice(depositInr).compactFormatted}</span>
          ) : null}
          {depositInr && maintenanceMonthlyInr ? <span aria-hidden="true">·</span> : null}
          {maintenanceMonthlyInr && maintenanceMonthlyInr > 0 ? (
            <span>+{formatIndianPrice(maintenanceMonthlyInr).fullFormatted}/mo maint.</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
