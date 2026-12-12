import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Input, type InputProps } from "./input";

interface ComboboxInputProps extends InputProps {
  expanded: boolean;
  listboxId: string;
  activeOptionId?: string;
}

export const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(
  ({ expanded, listboxId, activeOptionId, ...props }, ref) => (
    <Input
      {...props}
      ref={ref}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={expanded}
      aria-controls={expanded ? listboxId : undefined}
      aria-activedescendant={expanded ? activeOptionId : undefined}
    />
  )
);
ComboboxInput.displayName = "ComboboxInput";

export function ComboboxList({ className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return <div role="listbox" className={cn("max-h-80 overflow-y-auto overscroll-contain", className)} {...props} />;
}

export function ComboboxOption({ selected, className, ...props }: React.ComponentPropsWithoutRef<"li"> & { selected: boolean }) {
  return (
    <li
      role="option"
      aria-selected={selected}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2.5 text-sm transition-colors duration-fast",
        selected ? "bg-accent-subtle text-foreground" : "hover:bg-section",
        className
      )}
      {...props}
    />
  );
}
