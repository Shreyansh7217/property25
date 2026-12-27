"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { flattenOwnerSiteVisits, type OwnerEnquiryPropertyOption } from "@/components/owner/owner-enquiry-helpers";
import type { OwnerEnquiryWorkspaceItem } from "@/components/owner/owner-enquiries-console";
import { OwnerSiteVisitsWorkspace } from "@/components/owner/owner-site-visits-workspace";
import { OwnerPageHeader } from "@/components/owner/owner-workspace-primitives";

export function OwnerVisitsPage({
  enquiries,
  properties,
  initialPropertyId,
}: {
  enquiries: OwnerEnquiryWorkspaceItem[];
  properties: OwnerEnquiryPropertyOption[];
  initialPropertyId: string;
}) {
  const router = useRouter();
  const [propertyId, setPropertyId] = React.useState(initialPropertyId);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [refreshing, startRefresh] = React.useTransition();

  const visits = React.useMemo(
    () => flattenOwnerSiteVisits(enquiries, new Map(properties.map((property) => [property.id, property]))),
    [enquiries, properties]
  );

  async function runAction(enquiryId: string, payload: Record<string, unknown>, successMessage: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/owner/enquiries/${encodeURIComponent(enquiryId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof body?.message === "string" ? body.message : "This visit could not be updated. Please try again.");
        return false;
      }
      setNotice(successMessage);
      startRefresh(() => router.refresh());
      return true;
    } catch {
      setError("The connection dropped before this was confirmed. Reload the page to see the current status before trying again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <OwnerPageHeader
        eyebrow="Buyer activity"
        title="Site visits"
        description="Confirm, reschedule or cancel visits to your properties. A visit is booked only after you confirm it. All times are in IST."
      />
      {notice ? (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>
      ) : null}
      <OwnerSiteVisitsWorkspace
        visits={visits}
        properties={properties}
        selectedPropertyId={propertyId}
        onSelectPropertyId={setPropertyId}
        actionBusy={busy || refreshing}
        actionError={error}
        onRunAction={runAction}
        onOpenEnquiry={(id) => router.push(`/dashboard/owner/enquiries?enquiryId=${encodeURIComponent(id)}`)}
      />
    </div>
  );
}
