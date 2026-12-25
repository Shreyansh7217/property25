import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface SwitchProps
  extends Omit<React.ComponentPropsWithoutRef<"input">, "type" | "role"> {
  onCheckedChange?: (checked: boolean) => void;
}

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, onChange, onCheckedChange, ...props }, ref) => (
    <span className={cn("relative inline-flex size-11 shrink-0 items-center justify-center", className)}>
      <input
        {...props}
        ref={ref}
        type="checkbox"
        role="switch"
        onChange={(event) => {
          onChange?.(event);
          onCheckedChange?.(event.target.checked);
        }}
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-10 rounded-full border border-input bg-surface transition-colors duration-fast after:absolute after:start-0.5 after:top-0.5 after:size-[18px] after:rounded-full after:bg-muted-foreground after:transition-transform after:duration-fast peer-checked:border-accent peer-checked:bg-accent peer-checked:after:translate-x-4 peer-checked:after:bg-accent-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:opacity-60 rtl:peer-checked:after:-translate-x-4"
      />
    </span>
  )
);
Switch.displayName = "Switch";
