"use client";

import * as React from "react";
import type { BrokerCommandItem } from "@/components/broker/broker-navigation-config";
import { formatPropertyListingStatusLabel } from "@/components/broker/broker-property-primitives";
import { formatLeadStageLabel } from "@/lib/broker/lead-labels";

const MIN_CHARS = 2;
const PER_GROUP = 5;

export type BrokerRecordSearchState = "idle" | "loading" | "ready" | "failed";

interface ListingHit {
  id: string;
  title: string;
  referenceCode: string;
  status: string;
  locality?: string;
  city?: string;
}

interface LeadHit {
  id: string;
  status: string;
  contactName: string;
  property: { title: string } | null;
}

/**
 * Finds the signed-in broker's own listings and leads. It calls the same endpoints as the inventory and
 * lead pages, so the server decides what this person may see.
 */
export function useBrokerRecordSearch(query: string, open: boolean) {
  const [items, setItems] = React.useState<BrokerCommandItem[]>([]);
  const [state, setState] = React.useState<BrokerRecordSearchState>("idle");
  const text = open ? query.trim() : "";

  React.useEffect(() => {
    setItems([]);
    if (text.length < MIN_CHARS) {
      setState("idle");
      return;
    }
    setState("loading");
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const q = encodeURIComponent(text);
      const read = async <T,>(url: string): Promise<T[]> => {
        const res = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("search failed");
        return ((await res.json()) as { items?: T[] }).items ?? [];
      };
      const [listings, leads] = await Promise.allSettled([
        read<ListingHit>(`/api/broker/properties?q=${q}`),
        read<LeadHit>(`/api/broker/leads?view=crm&pageSize=${PER_GROUP}&q=${q}`),
      ]);
      if (controller.signal.aborted) return;
      const found: BrokerCommandItem[] = [];
      if (listings.status === "fulfilled") {
        for (const row of listings.value.slice(0, PER_GROUP)) {
          found.push({
            id: `listing-${row.id}`,
            label: row.title,
            description: [
              formatPropertyListingStatusLabel(row.status),
              [row.locality, row.city].filter(Boolean).join(", "),
              row.referenceCode,
            ]
              .filter(Boolean)
              .join(" · "),
            href: `/dashboard/broker/properties/${row.id}`,
            group: "Your listings",
            icon: "properties",
            keywords: [],
          });
        }
      }
      if (leads.status === "fulfilled") {
        for (const row of leads.value.slice(0, PER_GROUP)) {
          found.push({
            id: `lead-${row.id}`,
            label: row.contactName,
            description: [formatLeadStageLabel(row.status), row.property?.title]
              .filter(Boolean)
              .join(" · "),
            href: `/dashboard/broker/leads/${row.id}`,
            group: "Your leads",
            icon: "leads",
            keywords: [],
          });
        }
      }
      setItems(found);
      setState(
        listings.status === "rejected" && leads.status === "rejected" ? "failed" : "ready"
      );
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  return { items, state };
}
