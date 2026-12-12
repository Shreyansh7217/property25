import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface SectionHeadingProps
  extends React.HTMLAttributes<HTMLDivElement> {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
}

/**
 * Editorial SectionHeading component for property25 ("Architectural Clarity").
 * Pairs an architectural hairline eyebrow rule with Manrope display headings and slate copy.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  align = "left",
  as: Heading = "h2",
  className,
  ...props
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "items-center text-center sm:flex-col sm:items-center",
        className
      )}
      {...props}
    >
      <div className={cn("min-w-0 space-y-2.5", align === "center" && "max-w-2xl")}>
        {eyebrow ? (
          <p
            className={cn(
              "lsf-eyebrow-rule",
              align === "center" && "justify-center"
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <Heading className={Heading === "h1" ? "type-page-heading" : "lsf-section-heading"}>{title}</Heading>
        {description ? (
          <p
            className={cn(
              "lsf-subtitle max-w-2xl",
              align === "center" && "mx-auto"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}
