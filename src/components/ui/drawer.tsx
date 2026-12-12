"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { SheetContent } from "./sheet";

export {
  Sheet as Drawer,
  SheetTrigger as DrawerTrigger,
  SheetClose as DrawerClose,
  SheetHeader as DrawerHeader,
  SheetFooter as DrawerFooter,
  SheetTitle as DrawerTitle,
  SheetDescription as DrawerDescription,
} from "./sheet";

export const DrawerContent = React.forwardRef<
  React.ElementRef<typeof SheetContent>,
  Omit<React.ComponentPropsWithoutRef<typeof SheetContent>, "side">
>(({ className, closeLabel = "Close drawer", ...props }, ref) => (
  <SheetContent
    {...props}
    ref={ref}
    side="bottom"
    closeLabel={closeLabel}
    className={cn("max-h-[90dvh] rounded-t-xl pb-[max(1.5rem,var(--safe-bottom))]", className)}
  />
));
DrawerContent.displayName = "DrawerContent";
