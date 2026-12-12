import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface AccordionItemProps extends ComponentPropsWithoutRef<"details"> {
  label: ReactNode;
}

export function AccordionItem({ label, className, children, ...props }: AccordionItemProps) {
  return (
    <details className={cn("group rounded-md border border-border bg-surface", className)} {...props}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-md px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-fast group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-border px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </details>
  );
}
