"use client";

import * as React from "react";
import { Loader2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  VISIT_ACTION_COPY,
  visitActionsFor,
  type VisitAction,
} from "@/lib/broker/visit-actions";
import {
  buildIstIsoTimestamp,
  formatCrmTimestampIst,
  splitIsoToIstDateAndTime,
} from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";

export type VisitRespondHandler = (
  visitId: string,
  action: VisitAction,
  extra?: { scheduledAt?: string; note?: string }
) => Promise<void>;

/**
 * Buttons for one visit. Every change goes through a dialog that names the buyer and the time, and
 * the dialog stays open with the server's message if the change was not saved.
 */
export function VisitActionButtons({
  visit,
  customerName,
  propertyTitle,
  busy = false,
  touch = false,
  onRespond,
}: {
  visit: { id: string; status: string; scheduledAt: string };
  customerName: string;
  propertyTitle: string | null;
  busy?: boolean;
  touch?: boolean;
  onRespond: VisitRespondHandler;
}) {
  const [action, setAction] = React.useState<VisitAction | null>(null);
  const { primary, more } = visitActionsFor(visit.status, visit.scheduledAt);
  if (primary.length === 0 && more.length === 0) return null;
  const height = touch ? "h-11" : "h-9";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {primary.map((item, idx) => (
        <Button
          key={item}
          type="button"
          size="compact"
          variant={idx === 0 ? "default" : "outline"}
          disabled={busy}
          onClick={() => setAction(item)}
          className={cn(height, "px-3.5 text-xs")}
        >
          {VISIT_ACTION_COPY[item].button}
        </Button>
      ))}
      {more.length === 1 ? (
        <Button
          type="button"
          size="compact"
          variant="ghost"
          disabled={busy}
          onClick={() => setAction(more[0]!)}
          className={cn(height, "px-3 text-xs text-destructive")}
        >
          {VISIT_ACTION_COPY[more[0]!].button}
        </Button>
      ) : more.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy}
              aria-label={`More actions for the visit with ${customerName}`}
              className={cn(height, "px-2.5")}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="property25-theme property25-broker-shell w-52 text-xs"
          >
            {more.map((item) => (
              <DropdownMenuItem
                key={item}
                onSelect={() => setAction(item)}
                className={cn((item === "CANCEL" || item === "DECLINE") && "text-destructive")}
              >
                {VISIT_ACTION_COPY[item].button}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      <VisitActionDialog
        action={action}
        visit={visit}
        customerName={customerName}
        propertyTitle={propertyTitle}
        onClose={() => setAction(null)}
        onRespond={onRespond}
      />
    </div>
  );
}

function VisitActionDialog({
  action,
  visit,
  customerName,
  propertyTitle,
  onClose,
  onRespond,
}: {
  action: VisitAction | null;
  visit: { id: string; scheduledAt: string };
  customerName: string;
  propertyTitle: string | null;
  onClose: () => void;
  onRespond: VisitRespondHandler;
}) {
  const [note, setNote] = React.useState("");
  const [dateKey, setDateKey] = React.useState("");
  const [timeVal, setTimeVal] = React.useState("11:00");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!action) return;
    const parts = splitIsoToIstDateAndTime(visit.scheduledAt);
    setDateKey(parts.dateKey);
    setTimeVal(parts.time);
    setNote("");
    setError(null);
  }, [action, visit.scheduledAt]);

  const newIso = buildIstIsoTimestamp(dateKey, timeVal);
  const needsTime = action === "RESCHEDULE";
  const timeUnchanged =
    Boolean(newIso) && new Date(newIso!).getTime() === new Date(visit.scheduledAt).getTime();
  const timeInPast = Boolean(newIso) && new Date(newIso!).getTime() <= Date.now();
  const canSubmit = !needsTime || (Boolean(newIso) && !timeUnchanged && !timeInPast);
  const copy = action ? VISIT_ACTION_COPY[action] : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!action || saving || !canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onRespond(visit.id, action, {
        note,
        ...(needsTime && newIso ? { scheduledAt: newIso } : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The visit could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(action)} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="property25-theme property25-broker-shell sm:max-w-[460px]">
        {copy && action ? (
          <form onSubmit={submit} className="space-y-4 text-sm">
            <DialogHeader>
              <DialogTitle className="font-display text-lg font-bold">{copy.title}</DialogTitle>
              <DialogDescription className="text-sm leading-relaxed">{copy.effect}</DialogDescription>
            </DialogHeader>

            <div className="rounded-xl border border-border bg-warm/50 p-3.5">
              <p className="font-semibold text-foreground">{customerName}</p>
              {propertyTitle ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{propertyTitle}</p>
              ) : null}
              <p suppressHydrationWarning className="mt-1.5 text-xs font-medium text-foreground">
                {needsTime ? "Current time: " : ""}
                {formatCrmTimestampIst(visit.scheduledAt, true)} IST
              </p>
            </div>

            {needsTime ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor={`visit-date-${visit.id}`} className="block text-xs font-semibold">
                    New date
                  </label>
                  <input
                    id={`visit-date-${visit.id}`}
                    type="date"
                    required
                    value={dateKey}
                    onChange={(e) => setDateKey(e.target.value)}
                    className="h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={`visit-time-${visit.id}`} className="block text-xs font-semibold">
                    New time (IST)
                  </label>
                  <input
                    id={`visit-time-${visit.id}`}
                    type="time"
                    required
                    value={timeVal}
                    onChange={(e) => setTimeVal(e.target.value)}
                    className="h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm"
                  />
                </div>
                {timeInPast && !timeUnchanged ? (
                  <p className="col-span-2 text-xs font-medium text-destructive">
                    Choose a time in the future.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor={`visit-note-${visit.id}`} className="block text-xs font-semibold">
                {copy.noteLabel}
              </label>
              <textarea
                id={`visit-note-${visit.id}`}
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive"
              >
                {error}
              </p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
                Go back
              </Button>
              <Button
                type="submit"
                variant={action === "CANCEL" || action === "DECLINE" ? "destructive" : "default"}
                disabled={saving || !canSubmit}
              >
                {saving ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                {copy.submit}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
