"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Save,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export type CmsSaveStatus =
  | "idle"
  | "unsaved"
  | "saving"
  | "saved"
  | "publishing"
  | "published"
  | "failed";

export interface CmsEditorialActionBarProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  status: CmsSaveStatus;
  draftVersion?: number;
  publishedVersion?: number | null;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  saveLabel?: string;
  publishLabel?: string;
  busy?: boolean;
  extraActions?: React.ReactNode;
  className?: string;
}

/**
 * Unified Enterprise CMS Save / Draft / Publish Action Bar (UI-07)
 * Provides consistent semantic state badges and predictable action placement
 * across Page Builder, Branding Studio, Site Settings, and Editorial Editors.
 */
export function CmsEditorialActionBar({
  title,
  subtitle,
  eyebrow,
  status,
  draftVersion,
  publishedVersion,
  onSaveDraft,
  onPublish,
  saveLabel,
  publishLabel = "Publish Live",
  busy = false,
  extraActions,
  className,
}: CmsEditorialActionBarProps) {
  return (
    <div
      className={cn(
        "sticky top-[68px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/95 p-3.5 shadow-subtle backdrop-blur-sm sm:p-4 sm:px-5 lg:top-[76px]",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="truncate font-display text-base font-bold text-primary sm:text-xl">
            {title}
          </h2>
          <CmsStatusPill
            status={status}
            draftVersion={draftVersion}
            publishedVersion={publishedVersion}
          />
        </div>
        {subtitle ? (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {extraActions}
        {onSaveDraft ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={onSaveDraft}
            className="h-10 flex-1 gap-1.5 border-accent/40 text-accent hover:bg-accent-subtle hover:text-accent sm:h-9 sm:flex-initial"
          >
            {status === "saving" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{saveLabel ?? (draftVersion ? `Save Draft (v${draftVersion})` : "Save Draft")}</span>
          </Button>
        ) : null}
        {onPublish ? (
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={busy}
            onClick={onPublish}
            className="h-10 flex-1 gap-1.5 sm:h-9 sm:flex-initial"
          >
            {status === "publishing" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{publishLabel}</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function CmsStatusPill({
  status,
  draftVersion,
  publishedVersion,
}: {
  status: CmsSaveStatus;
  draftVersion?: number;
  publishedVersion?: number | null;
}) {
  if (status === "saving" || status === "publishing") {
    return (
      <span
        data-testid="cms-save-status-pill"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-subtle px-2.5 py-0.5 text-[11px] font-semibold text-accent"
      >
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>{status === "publishing" ? "Publishing..." : "Saving..."}</span>
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span
        data-testid="cms-save-status-pill"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive"
      >
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        <span>Save Failed</span>
      </span>
    );
  }

  if (status === "unsaved") {
    return (
      <span
        data-testid="cms-save-status-pill"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span>Unsaved Changes</span>
      </span>
    );
  }

  if (status === "published") {
    return (
      <span
        data-testid="cms-save-status-pill"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>
          Published{publishedVersion ? ` · v${publishedVersion}` : ""}
        </span>
      </span>
    );
  }

  if (status === "saved") {
    return (
      <span
        data-testid="cms-save-status-pill"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>Draft Saved{draftVersion ? ` · v${draftVersion}` : ""}</span>
      </span>
    );
  }

  return (
    <span
      data-testid="cms-save-status-pill"
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-section px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
    >
      <span>
        {publishedVersion ? `Live v${publishedVersion}` : "Draft"}
        {draftVersion && publishedVersion && draftVersion > publishedVersion
          ? ` · Draft v${draftVersion}`
          : ""}
      </span>
    </span>
  );
}
