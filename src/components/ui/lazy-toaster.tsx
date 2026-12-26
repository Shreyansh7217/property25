"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useToast } from "@/hooks/use-toast";

const Toaster = dynamic(() => import("@/components/ui/toast").then((m) => m.Toaster), { ssr: false });

/** Loads the toast library with the first message, so pages that show none never fetch it. */
export function LazyToaster({ viewportClassName }: { viewportClassName?: string }) {
  const { toasts } = useToast();
  const [needed, setNeeded] = React.useState(false);
  if (toasts.length > 0 && !needed) setNeeded(true);
  return needed ? <Toaster viewportClassName={viewportClassName} /> : null;
}
