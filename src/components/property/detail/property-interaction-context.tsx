"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { CompareTrayEntry } from "@/components/compare/compare-context";
import { useSavedPropertiesOptional } from "@/components/property/saved-properties-context";
import { notifySavedPropertiesChanged } from "@/lib/properties/saved-events";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";

export interface PropertyInteractionContextValue {
  isSaved: boolean;
  saving: boolean;
  saveNotice: string | null;
  copiedShare: boolean;
  shareNotice: string | null;
  canSave: boolean;
  handleToggleSave: () => Promise<void>;
  handleShare: () => Promise<void>;
}

const PropertyInteractionContext =
  React.createContext<PropertyInteractionContextValue | null>(null);

export interface PropertyInteractionProviderProps {
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
  locationLabel: string;
  initialIsSaved: boolean;
  isDemoPreview: boolean;
  /** Listing summary used when the visitor saves without an account. */
  savedEntry?: CompareTrayEntry;
  children: React.ReactNode;
}

/**
 * Single source of truth synchronizing Property Save (Wishlist) and Canonical Share
 * across PropertyDetailHero and PropertyPhotoLightbox.
 * Preserves authentication 401 redirects, demo guards, and canonical public share URLs.
 */
export function PropertyInteractionProvider({
  propertyId,
  propertySlug,
  propertyTitle,
  locationLabel,
  initialIsSaved,
  isDemoPreview,
  savedEntry,
  children,
}: PropertyInteractionProviderProps) {
  const router = useRouter();
  const publicReadOnly = usePublicReadOnly();
  const shared = useSavedPropertiesOptional();
  const useShared = shared !== null && savedEntry !== undefined && !isDemoPreview;
  const [localSaved, setIsSaved] = React.useState(initialIsSaved);
  const [localSaving, setSaving] = React.useState(false);
  const isSaved = useShared ? shared.isSaved(propertyId) : localSaved;
  const saving = useShared ? shared.isPending(propertyId) : localSaving;
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);
  const [copiedShare, setCopiedShare] = React.useState(false);
  const [shareNotice, setShareNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    setIsSaved(initialIsSaved);
  }, [initialIsSaved, propertyId]);

  const canSave = useShared ? shared.mode !== "off" : !publicReadOnly && !isPublicLaunchMode();

  const handleToggleSave = React.useCallback(async () => {
    if (publicReadOnly) return;
    if (isDemoPreview) {
      setSaveNotice("Sample preview listings cannot be saved.");
      return;
    }

    if (useShared) {
      await shared.toggle(savedEntry, !isSaved);
      return;
    }

    setSaving(true);
    setSaveNotice(null);
    try {
      const endpoint = isSaved
        ? `/api/account/saved-properties/${encodeURIComponent(propertyId)}`
        : "/api/account/saved-properties";
      const response = await fetch(endpoint, {
        method: isSaved ? "DELETE" : "POST",
        headers: isSaved ? undefined : { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ propertyId }),
      });

      if (response.status === 401) {
        const nextUrl = encodeURIComponent(`/property/${propertySlug}`);
        router.push(`/login?redirectTo=${nextUrl}`);
        return;
      }

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        setSaveNotice(err.message ?? "Unable to update saved property.");
        return;
      }

      notifySavedPropertiesChanged();
      setIsSaved((prev) => !prev);
      setSaveNotice(
        isSaved
          ? "Removed from Saved Properties."
          : "Saved to your property25 account."
      );
    } catch {
      setSaveNotice("Network error while updating Saved Properties.");
    } finally {
      setSaving(false);
    }
  }, [publicReadOnly, isDemoPreview, isSaved, propertyId, propertySlug, router, shared, useShared, savedEntry]);

  const handleShare = React.useCallback(async () => {
    setShareNotice(null);
    const canonicalPath = isDemoPreview
      ? `/property/demo/${propertySlug}`
      : `/property/${propertySlug}`;
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${canonicalPath}`
        : canonicalPath;

    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          title: propertyTitle,
          text: `${propertyTitle}${locationLabel ? ` — ${locationLabel}` : ""}`,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setShareNotice("Public listing link copied to clipboard.");
        setTimeout(() => {
          setCopiedShare(false);
          setShareNotice(null);
        }, 2800);
        return;
      }
      setShareNotice(`Copy link: ${shareUrl}`);
    } catch {
      // User dismissed native share dialog cleanly
    }
  }, [isDemoPreview, propertySlug, propertyTitle, locationLabel]);

  const value = React.useMemo<PropertyInteractionContextValue>(
    () => ({
      isSaved,
      saving,
      saveNotice,
      copiedShare,
      shareNotice,
      canSave,
      handleToggleSave,
      handleShare,
    }),
    [
      isSaved,
      saving,
      saveNotice,
      copiedShare,
      shareNotice,
      canSave,
      handleToggleSave,
      handleShare,
    ]
  );

  return (
    <PropertyInteractionContext.Provider value={value}>
      {children}
    </PropertyInteractionContext.Provider>
  );
}

export function usePropertyInteractionOptional(): PropertyInteractionContextValue | null {
  return React.useContext(PropertyInteractionContext);
}
