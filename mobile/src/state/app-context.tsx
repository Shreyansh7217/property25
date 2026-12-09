import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import { useQuery } from "@tanstack/react-query";
import { fetchMobileBootstrap, fetchMobileSession } from "../api/endpoints";
import {
  clearSecureSessionToken,
  readSecureSessionToken,
  saveSecureSessionToken,
} from "../auth/secure-session";
import { resolveMobileConfig } from "../config/env";
import type {
  MobileBootstrapResponse,
  MobileSessionState,
  PropertySearchFilters,
  PublicCityRecord,
} from "../contracts/api";
import { MOBILE_STRINGS, type MobileLocale, type MobileStringBundle } from "../i18n/strings";

const MAX_COMPARE_ITEMS = 4;

interface MobileAppContextValue {
  config: ReturnType<typeof resolveMobileConfig>;
  isOnline: boolean;
  locale: MobileLocale;
  setLocale: (loc: MobileLocale) => void;
  t: MobileStringBundle;
  bootstrap: MobileBootstrapResponse | null;
  bootstrapLoading: boolean;
  bootstrapError: string | null;
  refetchBootstrap: () => void;
  selectedCity: PublicCityRecord | null;
  setSelectedCity: (city: PublicCityRecord | null) => void;
  searchFilters: PropertySearchFilters;
  setSearchFilters: React.Dispatch<React.SetStateAction<PropertySearchFilters>>;
  resetSearchFilters: () => void;
  compareSlugs: string[];
  toggleCompareSlug: (slug: string) => { added: boolean; limitReached: boolean };
  removeCompareSlug: (slug: string) => void;
  clearCompareSlugs: () => void;
  sessionToken: string | null;
  sessionState: MobileSessionState | null;
  setAuthenticatedToken: (token: string | null) => Promise<void>;
}

const MobileAppContext = createContext<MobileAppContextValue | null>(null);

export function MobileAppProvider({ children }: { children: React.ReactNode }) {
  const config = useMemo(() => resolveMobileConfig(), []);
  const [isOnline, setIsOnline] = useState(true);
  const [locale, setLocale] = useState<MobileLocale>("en");
  const [selectedCity, setSelectedCityState] = useState<PublicCityRecord | null>(null);
  const [searchFilters, setSearchFilters] = useState<PropertySearchFilters>({
    purpose: "BUY",
    sort: "RELEVANCE",
    page: 1,
    pageSize: 12,
  });
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected !== false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    readSecureSessionToken()
      .then((tok) => {
        if (tok) setSessionToken(tok);
      })
      .catch(() => {
        // Ignore storage read errors safely
      });
  }, []);

  const bootstrapQuery = useQuery({
    queryKey: ["mobile-bootstrap", config.apiBaseUrl],
    queryFn: ({ signal }) => fetchMobileBootstrap({ signal }),
    staleTime: 60_000,
    retry: 1,
  });

  const sessionQuery = useQuery({
    queryKey: ["mobile-session", sessionToken],
    queryFn: ({ signal }) => fetchMobileSession(sessionToken, { signal }),
    enabled: Boolean(sessionToken),
    staleTime: 30_000,
  });

  const setSelectedCity = (city: PublicCityRecord | null) => {
    setSelectedCityState(city);
    setSearchFilters((prev) => ({
      ...prev,
      city: city?.name || undefined,
      page: 1,
    }));
  };

  const resetSearchFilters = () => {
    setSearchFilters({
      city: selectedCity?.name || undefined,
      purpose: "BUY",
      sort: "RELEVANCE",
      page: 1,
      pageSize: 12,
    });
  };

  const toggleCompareSlug = (slug: string) => {
    if (compareSlugs.includes(slug)) {
      setCompareSlugs((prev) => prev.filter((s) => s !== slug));
      return { added: false, limitReached: false };
    }
    if (compareSlugs.length >= MAX_COMPARE_ITEMS) {
      return { added: false, limitReached: true };
    }
    setCompareSlugs((prev) => [...prev, slug]);
    return { added: true, limitReached: false };
  };

  const removeCompareSlug = (slug: string) => {
    setCompareSlugs((prev) => prev.filter((s) => s !== slug));
  };

  const clearCompareSlugs = () => setCompareSlugs([]);

  const setAuthenticatedToken = async (token: string | null) => {
    if (token) {
      await saveSecureSessionToken(token);
      setSessionToken(token);
    } else {
      await clearSecureSessionToken();
      setSessionToken(null);
    }
  };

  const value: MobileAppContextValue = {
    config,
    isOnline,
    locale,
    setLocale,
    t: MOBILE_STRINGS[locale],
    bootstrap: bootstrapQuery.data ?? null,
    bootstrapLoading: bootstrapQuery.isLoading,
    bootstrapError: bootstrapQuery.error ? bootstrapQuery.error.message : null,
    refetchBootstrap: () => {
      void bootstrapQuery.refetch();
    },
    selectedCity,
    setSelectedCity,
    searchFilters,
    setSearchFilters,
    resetSearchFilters,
    compareSlugs,
    toggleCompareSlug,
    removeCompareSlug,
    clearCompareSlugs,
    sessionToken,
    sessionState: sessionQuery.data ?? null,
    setAuthenticatedToken,
  };

  return <MobileAppContext.Provider value={value}>{children}</MobileAppContext.Provider>;
}

export function useMobileApp() {
  const ctx = useContext(MobileAppContext);
  if (!ctx) {
    throw new Error("useMobileApp must be used inside MobileAppProvider.");
  }
  return ctx;
}
