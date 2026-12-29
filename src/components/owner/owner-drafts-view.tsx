"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, FileText, Trash2 } from "lucide-react";
import { OwnerReadinessList, OwnerSlotNotice } from "@/components/owner/owner-overview-sections";
import { OwnerEmptyState, OwnerPageHeader } from "@/components/owner/owner-workspace-primitives";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { formatIstDate, formatIstDateTime } from "@/lib/owner/listing-state";
import type { OwnerListingSummary, OwnerWorkspaceState } from "@/modules/owner/workspace-state";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export function OwnerDraftsView({ drafts, slot }: { drafts: OwnerListingSummary[]; slot: OwnerWorkspaceState["slot"] }) {
  const router = useRouter();
  const [removing, setRemoving] = React.useState<OwnerListingSummary | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function remove() {
    if (!removing) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/account/properties/${encodeURIComponent(removing.id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ARCHIVE", expectedVersion: removing.version }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast({ variant: "destructive", title: "Draft not removed", description: body.message ?? "Please try again." });
        return;
      }
      toast({ title: "Draft removed", description: "You can still find it under My Properties, in Archived." });
      setRemoving(null);
      router.refresh();
    } catch {
      toast({ variant: "destructive", title: "Draft not removed", description: "Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <OwnerPageHeader
        eyebrow="Workspace"
        title="Drafts"
        description="Listings you have started. Drafts are free, private to you, and stay here until you finish or remove them."
        actions={
          drafts.length > 0 ? (
            <Button asChild size="lg" variant="outline" className="h-11 rounded-xl px-5 text-sm font-semibold">
              <Link href="/post-property">Start another draft</Link>
            </Button>
          ) : undefined
        }
      />
      {slot ? <OwnerSlotNotice slot={slot} /> : null}

      {drafts.length === 0 ? (
        <OwnerEmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title="No drafts"
          description="Start a listing and save it at any point. It waits here until you are ready to submit it."
          action={
            <Button asChild size="lg" className="h-11 rounded-xl px-5 text-sm font-semibold">
              <Link href="/post-property">Start a listing</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {drafts.map((draft) => {
            const done = draft.readiness.filter((item) => item.done).length;
            const base = `/dashboard/owner/properties/${encodeURIComponent(draft.id)}`;
            return (
              <li key={draft.id} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle md:grid md:grid-cols-[220px_minmax(0,1fr)]">
                <div className="relative h-40 bg-background md:h-full">
                  {draft.coverImageUrl ? (
                    <Image src={draft.coverImageUrl} alt="" fill unoptimized={needsOriginalPhoto(draft.coverImageUrl)} sizes="(max-width: 768px) 100vw, 220px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-blue-700">
                      <Building2 className="h-6 w-6" aria-hidden="true" />
                      <span className="sr-only">No photo yet</span>
                    </div>
                  )}
                </div>
                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-words font-display text-lg font-bold text-foreground">{draft.title}</h2>
                      <p className="text-xs leading-5 text-muted-foreground">
                        {draft.place ? `${draft.place} · ` : ""}Ref {draft.referenceCode} · Created {formatIstDate(draft.createdAt)} · Last saved {formatIstDateTime(draft.updatedAt)}
                      </p>
                    </div>
                    <Badge variant={done === draft.readiness.length ? "success" : "warning"} className="text-[11px]">
                      {done} of {draft.readiness.length} ready
                    </Badge>
                  </div>
                  <OwnerReadinessList items={draft.readiness} />
                  <p className="text-xs leading-5 text-muted-foreground">
                    Some property types ask for a few more details. The form checks them before you submit.
                    {draft.paidAndWaiting ? " This listing is already paid for." : ""}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button asChild className="h-11 rounded-xl px-5 text-sm font-semibold sm:h-10">
                      <Link href={`${base}/edit`}>Continue listing</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-xl px-4 text-sm sm:h-10">
                      <Link href={`${base}/preview`}>Preview</Link>
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setRemoving(draft)} className="h-11 gap-1.5 rounded-xl px-3 text-sm text-muted-foreground hover:text-destructive sm:h-10">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove this draft?"
        description={removing ? `"${removing.title}" moves to Archived. It cannot be submitted from there.${removing.paidAndWaiting ? " This listing is already paid for, so contact support before removing it." : ""}` : ""}
        confirmLabel="Remove draft"
        tone="destructive"
        pending={busy}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
