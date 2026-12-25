import * as React from "react";
import { cn } from "@/lib/utils/cn";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("p25-skeleton rounded-md", className)}
      {...props}
    />
  );
}

export { Skeleton };
