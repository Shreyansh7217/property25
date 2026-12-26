"use client";

import * as React from "react";
import { recordRecentlyViewed } from "@/lib/properties/recently-viewed";

export function RecentlyViewedRecorder({ slug }: { slug: string }) {
  React.useEffect(() => recordRecentlyViewed(slug), [slug]);
  return null;
}
