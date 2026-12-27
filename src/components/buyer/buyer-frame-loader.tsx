"use client";

import dynamic from "next/dynamic";

/** Its own download: every account type shares the dashboard layout, and only buyers need this part. */
export const BuyerFrame = dynamic(() => import("@/components/buyer/buyer-frame").then((module) => module.BuyerFrame));
