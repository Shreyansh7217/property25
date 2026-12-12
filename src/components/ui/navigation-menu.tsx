import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";

export function NavigationMenu({ className, ...props }: ComponentPropsWithoutRef<"nav">) {
  return <nav className={cn("min-w-0", className)} {...props} />;
}

export function NavigationMenuList({ className, ...props }: ComponentPropsWithoutRef<"ul">) {
  return <ul className={cn("flex flex-wrap items-center gap-1", className)} {...props} />;
}

export function NavigationMenuLink({ className, ...props }: ComponentPropsWithoutRef<"a">) {
  return (
    <a
      className={cn("inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground hover:bg-secondary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-primary-subtle aria-[current=page]:text-primary", className)}
      {...props}
    />
  );
}
