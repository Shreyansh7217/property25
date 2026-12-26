"use client";

import * as React from "react";
import { Check, GitCompareArrows, Heart, Loader2, LockKeyhole, Share2 } from "lucide-react";
import { usePropertyCompare } from "@/components/compare/compare-context";
import { useSavedPropertiesOptional } from "@/components/property/saved-properties-context";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { toast } from "@/hooks/use-toast";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

/** Round button that sits on a card photo. */
const PhotoAction = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }
>(({ active = false, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    className={cn(
      "p25-hit-area flex h-9 w-9 items-center justify-center rounded-full border shadow-subtle transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
      active
        ? "border-primary/35 bg-surface text-primary"
        : "border-border/75 bg-surface text-foreground hover:text-primary",
      className
    )}
    {...props}
  />
));
PhotoAction.displayName = "PhotoAction";

export function ShareAction({ title, href }: { title: string; href: string }) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const share = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const url = `${window.location.origin}${href}`;
    // The system share sheet is what people expect on a phone; on a desktop a copied link is quicker.
    const onTouchDevice = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    if (onTouchDevice && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Could not copy the link", description: url, variant: "destructive" });
    }
  };

  return (
    <PhotoAction onClick={share} aria-label={`Share ${title}`} title={copied ? "Link copied" : "Share"}>
      {copied ? (
        <Check className="h-4 w-4 text-success" aria-hidden="true" />
      ) : (
        <Share2 className="h-4 w-4" aria-hidden="true" />
      )}
    </PhotoAction>
  );
}

export function SaveAction({
  property,
  controlledSaved,
  onToggleSave,
}: {
  property: PropertySummary;
  controlledSaved?: boolean;
  onToggleSave?: (propertyId: string, saved: boolean) => void | Promise<void>;
}) {
  const publicReadOnly = usePublicReadOnly();
  const shared = useSavedPropertiesOptional();
  const [localSaved, setLocalSaved] = React.useState(false);
  const [localSaving, setLocalSaving] = React.useState(false);

  // A page that passes its own handler owns the state (the saved list removes rows itself).
  const usesShared = !onToggleSave && shared !== null && shared.mode !== "off";
  if (!onToggleSave && !usesShared && !publicReadOnly) return null;

  const saved = onToggleSave ? (controlledSaved ?? localSaved) : (shared?.isSaved(property.id) ?? false);
  const saving = onToggleSave ? localSaving : (shared?.isPending(property.id) ?? false);

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    if (!onToggleSave) {
      void shared?.toggle(property, !saved);
      return;
    }
    if (controlledSaved === undefined) setLocalSaved(!saved);
    const result = onToggleSave(property.id, !saved);
    if (result && typeof result.then === "function") {
      setLocalSaving(true);
      void Promise.resolve(result).finally(() => setLocalSaving(false));
    }
  };

  return (
    <PhotoAction
      onClick={publicReadOnly ? undefined : handleClick}
      disabled={publicReadOnly}
      active={saved}
      aria-busy={saving || undefined}
      aria-pressed={saved}
      aria-label={
        publicReadOnly
          ? `Saving ${property.title} is locked during launch`
          : saved
            ? `Remove ${property.title} from saved properties`
            : `Save ${property.title}`
      }
      title={publicReadOnly ? "Saving properties is locked during launch" : saved ? "Remove from saved" : "Save property"}
    >
      {publicReadOnly ? (
        <LockKeyhole className="h-4 w-4" aria-hidden="true" />
      ) : saving ? (
        <Loader2 className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
      )}
    </PhotoAction>
  );
}

export function CompareAction({ property }: { property: PropertySummary }) {
  const compare = usePropertyCompare(property.id);
  if (!compare) return null;
  return (
    <PhotoAction
      active={compare.isCompared}
      aria-pressed={compare.isCompared}
      aria-label={
        compare.isCompared ? `Remove ${property.title} from comparison` : `Add ${property.title} to comparison`
      }
      title={compare.isCompared ? "Remove from comparison" : "Compare"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        compare.toggle(property);
      }}
    >
      {compare.isCompared ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
      )}
    </PhotoAction>
  );
}
