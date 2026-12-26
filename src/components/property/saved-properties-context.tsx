"use client";

import * as React from "react";
import {
  toCompareTrayEntry,
  useCompareOptional,
  type CompareTrayEntry,
} from "@/components/compare/compare-context";
import { toast } from "@/hooks/use-toast";
import { requestSavedPropertyChange } from "@/lib/properties/saved-client";
import {
  notifySavedPropertiesChanged,
  SAVED_PROPERTIES_CHANGED_EVENT,
  type SavedPropertiesChange,
} from "@/lib/properties/saved-events";

/** account: stored on the account. guest: kept in this browser. off: saving is not available. */
export type SaveMode = "account" | "guest" | "off";

type SaveTarget = Parameters<typeof toCompareTrayEntry>[0] | CompareTrayEntry;

export interface SavedPropertiesContextValue {
  mode: SaveMode;
  count: number;
  isSaved: (propertyId: string) => boolean;
  isPending: (propertyId: string) => boolean;
  toggle: (property: SaveTarget, saved: boolean) => Promise<boolean>;
}

const SavedPropertiesContext = React.createContext<SavedPropertiesContextValue | null>(null);

const EMPTY: readonly string[] = [];
const SAVED_LINK = { href: "/saved", label: "View saved" };

function signInHref() {
  const here = `${window.location.pathname}${window.location.search}`;
  return `/login?redirectTo=${encodeURIComponent(here)}`;
}

function withId(ids: ReadonlySet<string>, id: string, present: boolean): ReadonlySet<string> {
  if (ids.has(id) === present) return ids;
  const next = new Set(ids);
  if (present) next.add(id);
  else next.delete(id);
  return next;
}

/**
 * One saved list for the whole public site. Hearts, the header count and the saved page all read
 * it, so a save on one card shows everywhere at once.
 */
export function SavedPropertiesProvider({
  mode,
  initialIds = EMPTY,
  children,
}: {
  mode: SaveMode;
  initialIds?: readonly string[];
  children: React.ReactNode;
}) {
  const device = useCompareOptional();
  const [accountIds, setAccountIds] = React.useState<ReadonlySet<string>>(() => new Set(initialIds));
  const [pending, setPending] = React.useState<ReadonlySet<string>>(() => new Set());
  const pendingRef = React.useRef(new Set<string>());

  // The server's list wins whenever a page is rendered again with a different one.
  const serverKey = initialIds.join(",");
  const [seenKey, setSeenKey] = React.useState(serverKey);
  if (seenKey !== serverKey) {
    setSeenKey(serverKey);
    setAccountIds(new Set(initialIds));
  }

  React.useEffect(() => {
    const onChange = (event: Event) => {
      const change = (event as CustomEvent<SavedPropertiesChange | null>).detail;
      if (change) setAccountIds((ids) => withId(ids, change.propertyId, change.saved));
    };
    window.addEventListener(SAVED_PROPERTIES_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(SAVED_PROPERTIES_CHANGED_EVENT, onChange);
  }, []);

  const shortlist = device?.shortlist;
  const toggleShortlist = device?.toggleShortlist;
  const removeShortlist = device?.removeShortlist;

  useMoveDeviceListToAccount(mode, shortlist, removeShortlist, accountIds);

  const isSaved = React.useCallback(
    (id: string) =>
      mode === "account" ? accountIds.has(id) : mode === "guest" && Boolean(shortlist?.some((entry) => entry.id === id)),
    [mode, accountIds, shortlist]
  );

  // Undo runs after later renders, so it must reach the current toggle, not the one that made the toast.
  const latestToggle = React.useRef<SavedPropertiesContextValue["toggle"] | null>(null);

  const toggle = React.useCallback(
    async (property: SaveTarget, saved: boolean): Promise<boolean> => {
      if (mode === "off") return false;

      if (mode === "guest") {
        if (!toggleShortlist || !shortlist) return false;
        const present = shortlist.some((entry) => entry.id === property.id);
        if (present === saved) return true;
        if (saved && shortlist.length >= device!.shortlistLimit) {
          toast({
            title: "Your list on this device is full",
            description: `It holds ${device!.shortlistLimit} properties. Sign in to save more.`,
            link: { href: signInHref(), label: "Sign in" },
          });
          return false;
        }
        toggleShortlist("location" in property ? toCompareTrayEntry(property) : property);
        toast(
          saved
            ? {
                title: "Saved on this device",
                description: "Sign in to keep it on your account.",
                link: SAVED_LINK,
              }
            : { title: "Removed from saved", undo: () => void latestToggle.current?.(property, true) }
        );
        return true;
      }

      if (pendingRef.current.has(property.id)) return false;
      pendingRef.current.add(property.id);
      setPending((ids) => withId(ids, property.id, true));
      setAccountIds((ids) => withId(ids, property.id, saved));
      const result = await requestSavedPropertyChange(property.id, saved);
      pendingRef.current.delete(property.id);
      setPending((ids) => withId(ids, property.id, false));

      if (result.status === "ok") {
        notifySavedPropertiesChanged({ propertyId: property.id, saved });
        toast({
          title: saved ? "Property saved" : "Removed from saved",
          ...(saved ? { link: SAVED_LINK } : { undo: () => void latestToggle.current?.(property, true) }),
        });
        return true;
      }

      setAccountIds((ids) => withId(ids, property.id, !saved));
      toast(
        result.status === "auth"
          ? {
              title: "Your session has ended",
              description: "Sign in again to change your saved properties.",
              link: { href: signInHref(), label: "Sign in" },
            }
          : {
              title: saved ? "Could not save this property" : "Could not remove this property",
              description: result.message,
              variant: "destructive",
            }
      );
      return false;
    },
    [mode, shortlist, toggleShortlist, device]
  );

  React.useEffect(() => {
    latestToggle.current = toggle;
  }, [toggle]);

  const value = React.useMemo<SavedPropertiesContextValue>(
    () => ({
      mode,
      count: mode === "account" ? accountIds.size : mode === "guest" ? (shortlist?.length ?? 0) : 0,
      isSaved,
      isPending: (id) => pending.has(id),
      toggle,
    }),
    [mode, accountIds, shortlist, isSaved, pending, toggle]
  );

  return <SavedPropertiesContext.Provider value={value}>{children}</SavedPropertiesContext.Provider>;
}

/** After sign-in, homes saved as a guest join the account; ones that fail stay on the device. */
function useMoveDeviceListToAccount(
  mode: SaveMode,
  shortlist: readonly CompareTrayEntry[] | undefined,
  removeShortlist: ((id: string) => void) | undefined,
  accountIds: ReadonlySet<string>
) {
  const started = React.useRef(false);
  React.useEffect(() => {
    if (mode !== "account" || started.current || !shortlist?.length || !removeShortlist) return;
    started.current = true;
    const entries = [...shortlist];
    void (async () => {
      let moved = 0;
      for (const entry of entries) {
        if (!accountIds.has(entry.id)) {
          const result = await requestSavedPropertyChange(entry.id, true);
          if (result.status !== "ok") continue;
          notifySavedPropertiesChanged({ propertyId: entry.id, saved: true });
          moved += 1;
        }
        removeShortlist(entry.id);
      }
      if (moved > 0) {
        toast({
          title: `${moved} ${moved === 1 ? "property" : "properties"} added to your account`,
          description: "You saved them on this device before signing in.",
        });
      }
    })();
  }, [mode, shortlist, removeShortlist, accountIds]);
}

export function useSavedPropertiesOptional(): SavedPropertiesContextValue | null {
  return React.useContext(SavedPropertiesContext);
}
