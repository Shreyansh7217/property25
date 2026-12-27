"use client";

import * as React from "react";
import { ListingDocumentationEditor } from "@/components/broker/listing-documentation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  Home,
  IndianRupee,
  KeyRound,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { DynamicPropertyFieldsStep } from "@/components/posting/dynamic-property-fields-step";
import {
  ListingCompletenessIndicator,
  MobileListingPreviewDialog,
  PropertyListingPreview,
  type PropertyListingPreviewData,
} from "@/components/posting/property-listing-preview";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";
import { resolveListingKind } from "@/lib/property/card-specs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MediaStorageStatus } from "@/lib/property/media-storage";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PublicCityOrRegionDto, PublicLocalityDto } from "@/modules/locations/service";
import {hydrateListingFieldValues} from "@/lib/property/listing-field-values";
import {validateDynamicFieldValues} from "@/modules/taxonomy/field-engine";
import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";
import type { PublicCategoryDto } from "@/modules/taxonomy/service";
import type { PlatformRoleType } from "@/types";
import type { ListingStatusValue } from "@/validations/property";
import {propertyPostingMutationSchema} from "@/validations/property-posting";
import type {
  PostPropertyConfigPayload,
  PropertyMediaInputItem,
} from "@/validations/property-posting";
import type { PropertyCategoryValue, PropertyTypeValue, TransactionTypeValue } from "@/validations/search";

const WIZARD_STEPS = [
  { key: "purpose", shortLabel: "Purpose" },
  { key: "categoryType", shortLabel: "Category" },
  { key: "location", shortLabel: "Location" },
  { key: "specifications", shortLabel: "Specs" },
  { key: "pricing", shortLabel: "Pricing" },
  { key: "amenities", shortLabel: "Amenities" },
  { key: "media", shortLabel: "Media" },
  { key: "descriptionAdvertiser", shortLabel: "Details" },
  { key: "reviewSubmit", shortLabel: "Submit" },
] as const;

export interface WizardEditableDraft {
  id: string;
  slug: string;
  referenceCode: string;
  status: ListingStatusValue;
  version: number;
  moderationReason?: string | null;
  listingPurposeCode: "BUY" | "RENT" | "LEASE";
  categoryDefinitionId: string | null;
  propertyTypeDefinitionId: string | null;
  stateId?: string | null;
  districtId?: string | null;
  cityId: string;
  localityId: string;
  subLocalityId: string | null;
  cityName?: string;
  localityName?: string;
  societyName: string;
  privateAddress: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  title: string;
  description: string;
  highlightsText: string[];
  price: number;
  priceFrequency: "ONE_TIME" | "MONTHLY" | "YEARLY";
  securityDeposit: number | null;
  maintenanceMonthly: number | null;
  isPriceNegotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  plotAreaSqft: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  coveredParkingCount: number;
  openParkingCount: number;
  furnishingStatus: string | null;
  facing: string | null;
  possessionStatus: string;
  availableFrom: string;
  propertyAgeYears: number | null;
  reraRegistrationNo: string;
  contactPreference: "PLATFORM_ENQUIRY" | "BUSINESS_PHONE" | "CALLBACK_ONLY";
  advertiserDisplayName: string;
  organizationId: string | null;
  amenityIds: string[];
  dynamicAttributes: Record<string, unknown>;
  media: PropertyMediaInputItem[];
}

export interface PropertyPostingWizardProps {
  categories: PublicCategoryDto[];
  cities: PublicCityOrRegionDto[];
  amenities: Array<{ id: string; code: string; name: string; category: string }>;
  limits: {
    maxImages: number;
    maxFloorPlans: number;
    maxVideos: number;
    maxBrochures: number;
    maxImageSizeMb: number;
    maxVideoSizeMb: number;
    maxDocumentSizeMb: number;
    requireCoverImage: boolean;
    reReviewOnCriticalEdit: boolean;
    allowedPurposes: Array<"BUY" | "RENT" | "LEASE">;
  };
  storageStatus: MediaStorageStatus;
  cmsConfig: PostPropertyConfigPayload;
  userContext: {
    fullName: string;
    activeRole: PlatformRoleType | null;
    roles: readonly PlatformRoleType[];
    organizations: Array<{
      id: string;
      name: string;
      type: string;
      status: string;
      membershipRole?: string;
      members?: Array<{ userId: string; fullName: string }>;
    }>;
  };
  initialDraft?: WizardEditableDraft | null;
}

export function PropertyPostingWizard({
  categories,
  cities,
  amenities,
  limits,
  storageStatus,
  cmsConfig,
  userContext,
  initialDraft = null,
}: PropertyPostingWizardProps) {
  const onlyCities = React.useMemo(
    () => cities.filter((c) => c.kind === "CITY"),
    [cities]
  );

  const [stepIndex, setStepIndex] = React.useState(0);
  const [propertyId, setPropertyId] = React.useState<string | undefined>(
    initialDraft?.id
  );
  const [propertySlug, setPropertySlug] = React.useState<string | undefined>(
    initialDraft?.slug
  );
  const [referenceCode, setReferenceCode] = React.useState<string | undefined>(
    initialDraft?.referenceCode
  );
  const [version, setVersion] = React.useState<number | undefined>(
    initialDraft?.version
  );
  const [status, setStatus] = React.useState<ListingStatusValue>(
    initialDraft?.status ?? "DRAFT"
  );

  // Step 1 & 2
  const [purpose, setPurpose] = React.useState<"BUY" | "RENT" | "LEASE">(
    initialDraft?.listingPurposeCode ?? limits.allowedPurposes[0] ?? "BUY"
  );

  const eligibleCategories = React.useMemo(
    () =>
      categories.filter((cat) =>
        cat.allowedPurposes.some((p) => p.code === purpose)
      ),
    [categories, purpose]
  );

  const [categoryId, setCategoryId] = React.useState<string>(
    initialDraft?.categoryDefinitionId ?? ""
  );

  const selectedCategory = React.useMemo(
    () =>
      eligibleCategories.find((c) => c.id === categoryId) ?? null,
    [eligibleCategories, categoryId]
  );

  const eligibleSubtypes = React.useMemo(() => {
    if (!selectedCategory) return [];
    return (selectedCategory.propertyTypes ?? []).filter((pt) =>
      pt.allowedPurposes.some((p) => p.code === purpose)
    );
  }, [selectedCategory, purpose]);

  const [propertyTypeId, setPropertyTypeId] = React.useState<string>(
    initialDraft?.propertyTypeDefinitionId ?? ""
  );

  const selectedSubtype = React.useMemo(
    () =>
      eligibleSubtypes.find((pt) => pt.id === propertyTypeId) ?? null,
    [eligibleSubtypes, propertyTypeId]
  );

  React.useEffect(() => {
    if (categoryId && !selectedCategory) {
      setCategoryId("");
    }
  }, [selectedCategory, categoryId]);

  React.useEffect(() => {
    if (propertyTypeId && !selectedSubtype) {
      setPropertyTypeId("");
    }
  }, [selectedSubtype, propertyTypeId]);

  // Step 3: Pan-India Cascading Location (State/UT -> District -> City/Town -> Locality)
  const [statesList, setStatesList] = React.useState<
    Array<{ id: string; code: string; name: string; type: "STATE" | "UNION_TERRITORY"; cityCount: number }>
  >([]);
  const [districtsList, setDistrictsList] = React.useState<
    Array<{ id: string; name: string; cityCount: number }>
  >([]);
  const [selectedStateId, setSelectedStateId] = React.useState(
    initialDraft?.stateId ?? ""
  );
  const [selectedDistrictId, setSelectedDistrictId] = React.useState(
    initialDraft?.districtId ?? ""
  );
  const [citySearchQuery, setCitySearchQuery] = React.useState("");
  const [searchedCities, setSearchedCities] = React.useState<PublicCityOrRegionDto[]>(
    () => onlyCities
  );
  const [loadingCities, setLoadingCities] = React.useState(false);

  const [cityId, setCityId] = React.useState(
    initialDraft?.cityId ?? ""
  );
  const [localityId, setLocalityId] = React.useState(initialDraft?.localityId ?? "");
  const [customLocalityName, setCustomLocalityName] = React.useState("");
  const [subLocalityId, setSubLocalityId] = React.useState(
    initialDraft?.subLocalityId ?? ""
  );
  // The saved locality comes first: the directory answers with 30 names at a time, and it may not be among them.
  const [localities, setLocalities] = React.useState<PublicLocalityDto[]>(() =>
    initialDraft?.localityId && initialDraft.localityName
      ? [
          {
            id: initialDraft.localityId,
            kind: "LOCALITY",
            name: initialDraft.localityName,
            slug: "",
            cityId: initialDraft.cityId,
            cityName: initialDraft.cityName ?? "",
            citySlug: "",
            stateName: "",
            localityName: initialDraft.localityName,
            subLocalityName: null,
            district: null,
            pincode: null,
            isPopular: false,
            aliases: [],
            matchedAlias: null,
          },
        ]
      : []
  );
  const [loadingLocalities, setLoadingLocalities] = React.useState(false);
  const [localitySearch, setLocalitySearch] = React.useState("");
  const [societyName, setSocietyName] = React.useState(initialDraft?.societyName ?? "");
  const [privateAddress, setPrivateAddress] = React.useState(
    initialDraft?.privateAddress ?? ""
  );
  const [pincode, setPincode] = React.useState(initialDraft?.pincode ?? "");
  const [latitude, setLatitude] = React.useState(
    initialDraft?.latitude != null ? String(initialDraft.latitude) : ""
  );
  const [longitude, setLongitude] = React.useState(
    initialDraft?.longitude != null ? String(initialDraft.longitude) : ""
  );

  const [locationError, setLocationError] = React.useState<string | null>(null);
  const [loadingStates, setLoadingStates] = React.useState(true);
  // Load all 28 States & 8 Union Territories once
  React.useEffect(() => {
    let active = true;
    fetch("/api/locations/states", { cache: "no-store", headers: { Accept: "application/json" } })
      .then((res) => {
        if (!res.ok) throw new Error("States could not be loaded.");
        return res.json();
      })
      .then((body: { items?: Array<{ id: string; code: string; name: string; type: "STATE" | "UNION_TERRITORY"; cityCount: number }> } | null) => {
        if (active && Array.isArray(body?.items)) {
          setStatesList(body.items);
          if (!body.items.length) setLocationError("No states are available. Please contact support.");
        }
      })
      .catch(() => {
        if (active) setLocationError("Unable to load states. Please refresh and try again.");
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load dependent Districts when State/UT changes
  React.useEffect(() => {
    if (!selectedStateId) {
      setDistrictsList([]);
      return;
    }
    let active = true;
    const controller = new AbortController();
    fetch(`/api/locations/districts?stateId=${encodeURIComponent(selectedStateId)}&limit=100`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { items?: Array<{ id: string; name: string; cityCount: number }> } | null) => {
        if (active && Array.isArray(body?.items)) {
          setDistrictsList(body.items);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedStateId]);

  // Fetch filtered Pan-India Cities/Towns when State, District, or search query changes
  React.useEffect(() => {
    if (!selectedStateId && !selectedDistrictId && !citySearchQuery.trim()) {
      setSearchedCities(onlyCities);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingCities(true);
      try {
        const params = new URLSearchParams({
          includeRegions: "false",
          limit: "40",
        });
        if (selectedStateId) params.set("stateId", selectedStateId);
        if (selectedDistrictId) params.set("districtId", selectedDistrictId);
        if (citySearchQuery.trim()) params.set("q", citySearchQuery.trim());

        const res = await fetch(`/api/locations/cities?${params.toString()}`, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (active && res.ok) {
          const body = (await res.json()) as { items?: PublicCityOrRegionDto[] };
          if (Array.isArray(body.items)) {
            setSearchedCities(body.items.filter((c) => c.kind === "CITY"));
          }
        }
      } catch {
        // Keep previous options gracefully
      } finally {
        if (active) setLoadingCities(false);
      }
    }, citySearchQuery.trim() ? 180 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedStateId, selectedDistrictId, citySearchQuery, onlyCities]);

  // Keep currently selected city always represented in dropdown options
  const availableCityOptions = React.useMemo(() => {
    const map = new Map<string, PublicCityOrRegionDto>();
    for (const c of searchedCities) map.set(c.id, c);
    if (cityId && !map.has(cityId)) {
      const fromInitial = onlyCities.find((c) => c.id === cityId);
      if (fromInitial) map.set(fromInitial.id, fromInitial);
    }
    return Array.from(map.values());
  }, [searchedCities, onlyCities, cityId]);

  const selectedCity = React.useMemo(
    () =>
      availableCityOptions.find((c) => c.id === cityId) ??
      onlyCities.find((c) => c.id === cityId) ??
      null,
    [availableCityOptions, onlyCities, cityId]
  );

  const selectedLocality = React.useMemo(
    () => localities.find((loc) => loc.id === localityId) ?? null,
    [localities, localityId]
  );

  const localityIdRef = React.useRef(localityId);
  React.useEffect(() => {
    localityIdRef.current = localityId;
  }, [localityId]);

  React.useEffect(() => {
    if (!selectedCity) return;
    let active = true;
    const controller = new AbortController();
    const delayMs = localitySearch.trim() ? 200 : 0;

    const timer = setTimeout(() => {
      setLoadingLocalities(true);
      const qParam = localitySearch.trim()
        ? `&q=${encodeURIComponent(localitySearch.trim())}`
        : "";
      fetch(
        `/api/locations/localities?city=${encodeURIComponent(selectedCity.slug)}&limit=30${qParam}`,
        { cache: "no-store", signal: controller.signal }
      )
        .then((res) => res.json())
        .then((body: { items?: PublicLocalityDto[] }) => {
          if (!active) return;
          const items = body.items ?? [];
          // Searching must not overwrite an explicitly chosen locality or manual area.
          setLocalities((previous) => {
            const selected = previous.find((item) => item.id === localityIdRef.current);
            return selected && !items.some((item) => item.id === selected.id)
              ? [selected, ...items]
              : items;
          });
        })
        .catch((err) => {
          if ((err as Error)?.name === "AbortError") return;
          if (active) setLocalities([]);
        })
        .finally(() => {
          if (active) setLoadingLocalities(false);
        });
    }, delayMs);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedCity, localitySearch]);

  // Step 4: Specifications & Taxonomy Schema
  const [coreSpecs, setCoreSpecs] = React.useState({
    bedrooms: initialDraft?.bedrooms != null ? String(initialDraft.bedrooms) : "",
    bathrooms: initialDraft?.bathrooms != null ? String(initialDraft.bathrooms) : "",
    balconies: initialDraft?.balconies != null ? String(initialDraft.balconies) : "",
    carpetAreaSqft:
      initialDraft?.carpetAreaSqft != null ? String(initialDraft.carpetAreaSqft) : "",
    builtUpAreaSqft:
      initialDraft?.builtUpAreaSqft != null ? String(initialDraft.builtUpAreaSqft) : "",
    superBuiltUpAreaSqft:
      initialDraft?.superBuiltUpAreaSqft != null
        ? String(initialDraft.superBuiltUpAreaSqft)
        : "",
    plotAreaSqft:
      initialDraft?.plotAreaSqft != null ? String(initialDraft.plotAreaSqft) : "",
    floorNumber:
      initialDraft?.floorNumber != null ? String(initialDraft.floorNumber) : "",
    totalFloors:
      initialDraft?.totalFloors != null ? String(initialDraft.totalFloors) : "",
    coveredParkingCount: String(initialDraft?.coveredParkingCount ?? 0),
    openParkingCount: String(initialDraft?.openParkingCount ?? 0),
    furnishingStatus: initialDraft?.furnishingStatus ?? "",
    facing: initialDraft?.facing ?? "",
    propertyAgeYears:
      initialDraft?.propertyAgeYears != null ? String(initialDraft.propertyAgeYears) : "",
  });
  const [dynamicValues, setDynamicValues] = React.useState<Record<string, unknown>>(
    initialDraft?.dynamicAttributes ?? {}
  );
  const [resolvedFields, setResolvedFields] = React.useState<ResolvedPropertyField[]>([]);
  const [loadingSchema, setLoadingSchema] = React.useState(false);
  const [prunedNotice, setPrunedNotice] = React.useState<string | null>(null);

  const dynamicValuesRef = React.useRef(dynamicValues);
  React.useEffect(() => {
    dynamicValuesRef.current = dynamicValues;
  }, [dynamicValues]);

  React.useEffect(() => {
    if (!propertyTypeId) {setResolvedFields([]);
    setSchemaError(null);return;}
    let active = true;
    const controller = new AbortController();
    setLoadingSchema(true);
    setSchemaError(null);
    fetch(
      `/api/taxonomy/fields?propertyTypeId=${encodeURIComponent(propertyTypeId)}&purpose=${encodeURIComponent(purpose)}`,
      { cache: "no-store", signal: controller.signal }
    )
      .then((res) => {if(!res.ok)throw new Error("Unable to load property specifications. Select the subtype again to retry.");return res.json();})
      .then((body: { fields?: ResolvedPropertyField[] }) => {
        if (!active) return;
        const fields = body.fields ?? [];
        setResolvedFields(fields);

        const nextAllowedKeys = new Set(fields.map((f) => f.key));
        const currentValues = dynamicValuesRef.current;
        const retained: Record<string, unknown> = {};
        const removed: string[] = [];
        for (const [k, v] of Object.entries(currentValues)) {
          if (v === undefined || v === null || v === "") continue;
          if (nextAllowedKeys.has(k)) {
            retained[k] = v;
          } else {
            removed.push(k);
          }
        }
        setDynamicValues(retained);
        setPrunedNotice(
          removed.length > 0
            ? `Adjusted subtype specifications: cleared ${removed.length} incompatible attribute(s) (${removed.join(", ")}).`
            : null
        );
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError") return;
        if (active) {setResolvedFields([]);
        setSchemaError("Unable to load property specifications. Please retry before continuing.");}
      })
      .finally(() => {
        if (active) setLoadingSchema(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [propertyTypeId, purpose]);

  // Step 5: Pricing
  const [price, setPrice] = React.useState(
    initialDraft?.price ? String(initialDraft.price) : ""
  );
  const [priceFrequency, setPriceFrequency] = React.useState<
    "ONE_TIME" | "MONTHLY" | "YEARLY"
  >(
    initialDraft?.priceFrequency ??
    (purpose === "BUY" ? "ONE_TIME" : "MONTHLY")
  );
  const [securityDeposit, setSecurityDeposit] = React.useState(
    initialDraft?.securityDeposit != null ? String(initialDraft.securityDeposit) : ""
  );
  const [maintenanceMonthly, setMaintenanceMonthly] = React.useState(
    initialDraft?.maintenanceMonthly != null
      ? String(initialDraft.maintenanceMonthly)
      : ""
  );
  const [isPriceNegotiable, setIsPriceNegotiable] = React.useState(
    initialDraft?.isPriceNegotiable ?? false
  );
  const [possessionStatus, setPossessionStatus] = React.useState(
    initialDraft?.possessionStatus ?? "READY_TO_MOVE"
  );
  const [availableFrom, setAvailableFrom] = React.useState(
    initialDraft?.availableFrom ?? ""
  );
  const [reraNo, setReraNo] = React.useState(initialDraft?.reraRegistrationNo ?? "");

  // Step 6: Amenities & Highlights
  const [selectedAmenityIds, setSelectedAmenityIds] = React.useState<string[]>(
    initialDraft?.amenityIds ?? []
  );
  const [highlightsText, setHighlightsText] = React.useState<string[]>(
    initialDraft?.highlightsText ?? []
  );
  const [newHighlight, setNewHighlight] = React.useState("");

  // Step 7: Media
  const [media, setMedia] = React.useState<PropertyMediaInputItem[]>(
    initialDraft?.media ?? []
  );

  // Step 8: Description & Advertiser
  const [title, setTitle] = React.useState(initialDraft?.title ?? "");
  const [description, setDescription] = React.useState(initialDraft?.description ?? "");
  const [advertiserDisplayName, setAdvertiserDisplayName] = React.useState(
    initialDraft?.advertiserDisplayName ?? userContext.fullName
  );
  const [contactPreference, setContactPreference] = React.useState<
    "PLATFORM_ENQUIRY" | "BUSINESS_PHONE" | "CALLBACK_ONLY"
  >(initialDraft?.contactPreference ?? "PLATFORM_ENQUIRY");
  const [organizationId, setOrganizationId] = React.useState<string>(
    initialDraft?.organizationId ?? ""
  );
  const [assignedToUserId, setAssignedToUserId] = React.useState<string>("");

  const selectedOrg = React.useMemo(
    () => userContext.organizations.find((org) => org.id === organizationId) ?? null,
    [userContext.organizations, organizationId]
  );

  // Save/Submit State & Unsaved Changes Guard
  const [isDirty, setDirtyFlag] = React.useState(false);
  const editCountRef = React.useRef(0);
  const setIsDirty = React.useCallback((dirty: boolean) => {
    if (dirty) editCountRef.current += 1;
    setDirtyFlag(dirty);
  }, []);
  const [saveFailed, setSaveFailed] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [schemaError,setSchemaError]=React.useState<string|null>(null);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);
  const [submittedComplete, setSubmittedComplete] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty && !submittedComplete) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, submittedComplete]);

  // Each step opens at its heading, and a problem is brought into view and read out.
  const formTopRef = React.useRef<HTMLDivElement>(null);
  const shownStepRef = React.useRef(stepIndex);
  React.useEffect(() => {
    if (shownStepRef.current === stepIndex && !stepError) return;
    shownStepRef.current = stepIndex;
    formTopRef.current?.focus({ preventScroll: true });
    formTopRef.current?.scrollIntoView?.({ block: "start" });
  }, [stepIndex, stepError]);

  const legacyCategory = (selectedCategory?.legacyCategory ??
    "RESIDENTIAL") as PropertyCategoryValue;
  const legacyType = (selectedSubtype?.legacyPropertyType ??
    "APARTMENT") as PropertyTypeValue;
  const legacyTxn: TransactionTypeValue =
    legacyCategory === "PG_COLIVING"
      ? "PG"
      : legacyCategory === "PLOT_LAND" && purpose === "BUY"
        ? "PLOT"
        : legacyCategory === "COMMERCIAL"
          ? "COMMERCIAL"
          : purpose === "BUY"
            ? "BUY"
            : "RENT";

  const currentStep = WIZARD_STEPS[stepIndex] ?? WIZARD_STEPS[0];
  const currentStepGuidance = cmsConfig.stepGuidance[currentStep.key];
  const subtypeHint = selectedSubtype
    ? cmsConfig.propertyTypeHints[selectedSubtype.code]
    : undefined;

  const numericPrice = Number(price) || 0;
  const areaBasisNum =
    Number(coreSpecs.carpetAreaSqft) ||
    Number(coreSpecs.superBuiltUpAreaSqft) ||
    Number(coreSpecs.builtUpAreaSqft) ||
    Number(coreSpecs.plotAreaSqft) ||
    0;
  const computedRateLabel =
    purpose === "BUY" && numericPrice > 0 && areaBasisNum > 0
      ? formatPricePerSqft(numericPrice / areaBasisNum)
      : null;

  const listingKind = React.useMemo(
    () =>
      resolveListingKind({
        transactionType: legacyTxn,
        category: legacyCategory,
        propertyType: legacyType,
      }),
    [legacyTxn, legacyCategory, legacyType]
  );

  function buildPayload(mode: "DRAFT" | "SUBMIT") {
    const optNum = (s: string) =>
      s.trim() !== "" && Number.isFinite(Number(s)) ? Number(s) : null;
    const optInt = (s: string) =>
      s.trim() !== "" && Number.isFinite(Number(s))
        ? Math.trunc(Number(s))
        : null;

    return {
      ...(propertyId ? { id: propertyId } : {}),
      ...(version ? { expectedVersion: version } : {}),
      mode,
      listingPurposeCode: purpose,
      categoryDefinitionId: selectedCategory?.id ?? null,
      propertyTypeDefinitionId: selectedSubtype?.id ?? propertyTypeId,
      cityId,
      localityId: localityId || null,
      customLocalityName: !localityId && customLocalityName.trim() ? customLocalityName.trim() : null,
      subLocalityId: subLocalityId || null,
      societyName: societyName.trim() || null,
      privateAddress: privateAddress.trim() || null,
      pincode: pincode.trim() || null,
      latitude: optNum(latitude),
      longitude: optNum(longitude),
      title: title.trim() || null,
      description: description.trim() || null,
      highlightsText,
      price: numericPrice,
      priceFrequency,
      securityDeposit: optNum(securityDeposit),
      maintenanceMonthly: optNum(maintenanceMonthly),
      isPriceNegotiable,
      bedrooms: listingKind.isResidential ? optInt(coreSpecs.bedrooms) : null,
      bathrooms: listingKind.isPlot ? null : optInt(coreSpecs.bathrooms),
      balconies: listingKind.isResidential ? optInt(coreSpecs.balconies) : null,
      carpetAreaSqft: listingKind.isPlot ? null : optNum(coreSpecs.carpetAreaSqft),
      builtUpAreaSqft: listingKind.isPlot ? null : optNum(coreSpecs.builtUpAreaSqft),
      superBuiltUpAreaSqft: listingKind.isPlot ? null : optNum(coreSpecs.superBuiltUpAreaSqft),
      plotAreaSqft: optNum(coreSpecs.plotAreaSqft),
      floorNumber: listingKind.isPlot ? null : optInt(coreSpecs.floorNumber),
      totalFloors: listingKind.isPlot ? null : optInt(coreSpecs.totalFloors),
      coveredParkingCount: listingKind.isPlot ? 0 : (optInt(coreSpecs.coveredParkingCount) ?? 0),
      openParkingCount: listingKind.isPlot ? 0 : (optInt(coreSpecs.openParkingCount) ?? 0),
      furnishingStatus: listingKind.isPlot ? null : (coreSpecs.furnishingStatus || null),
      facing: coreSpecs.facing || null,
      possessionStatus,
      availableFrom: availableFrom || null,
      propertyAgeYears: listingKind.isPlot ? null : optInt(coreSpecs.propertyAgeYears),
      reraRegistrationNo: reraNo.trim() || null,
      contactPreference,
      advertiserDisplayName: advertiserDisplayName.trim() || userContext.fullName,
      organizationId: organizationId || null,
      assignedToUserId: organizationId && assignedToUserId ? assignedToUserId : null,
      amenityIds: selectedAmenityIds,
      dynamicAttributes: dynamicValues,
      media,
    };
  }

  function navigateToStep(target:number){
    if(target>stepIndex){for(let idx=0;idx<target;idx++){const error=validateStepBeforeNext(idx);if(error){setStepIndex(idx);
    setStepError(error);return false;}}}
    setStepError(null);
    setStepIndex(target);
    // A listing that is live or in review is never changed without the advertiser asking.
    if (propertyId && status === "DRAFT" && isDirty && target !== stepIndex) void persistListing("DRAFT", true);
    return true;
  }
  function validateStepBeforeNext(idx: number): string | null {
    const stageFields:Record<number,string[]>={2:["privateAddress","pincode","latitude","longitude","customLocalityName","societyName"],3:["bedrooms","bathrooms","balconies","carpetAreaSqft","builtUpAreaSqft","superBuiltUpAreaSqft","plotAreaSqft","floorNumber","totalFloors","coveredParkingCount","openParkingCount","furnishingStatus","facing","propertyAgeYears"],4:["price","priceFrequency","securityDeposit","maintenanceMonthly","possessionStatus","availableFrom"],7:["title","description","highlightsText","advertiserDisplayName","contactPreference","reraRegistrationNo"]};
    const base=propertyPostingMutationSchema.safeParse(buildPayload("DRAFT"));
    if(!base.success){const issue=base.error.issues.find(issue=>stageFields[idx]?.includes(String(issue.path[0])));if(issue)return issue.message;}

    if(idx===0&&!limits.allowedPurposes.includes(purpose))return "Choose a listing purpose.";
    if([3,4,5].includes(idx)){
      if(loadingSchema)return "Please wait for property specifications to load.";
      if(schemaError)return schemaError;
      const payload=buildPayload("DRAFT");
      const pricingKeys=new Set(["sale_price","monthly_rent","security_deposit","available_from","possession_status"]);
      const fields=resolvedFields.filter(field=>idx===4?pricingKeys.has(field.key):idx===5?field.key==="amenities":!pricingKeys.has(field.key)&&field.key!=="amenities");
      const result=validateDynamicFieldValues(fields,purpose,hydrateListingFieldValues(payload,fields,dynamicValues));
      if(!result.valid)return Object.values(result.fieldErrors)[0] ?? "Complete the required property specifications.";
    }
    if (idx === 1 && (!selectedCategory || !selectedSubtype)) {
      return "Select both a property category and subtype to continue.";
    }
    if (idx === 2) {
      const hasLocality = Boolean(localityId) || customLocalityName.trim().length >= 2;
      if (!cityId || !hasLocality) {
        return "Select a city/town and choose or enter a locality/area name before proceeding.";
      }
      if (!privateAddress.trim() || privateAddress.trim().length < 5) {
        return "Enter street/unit address details (kept strictly private from public pages).";
      }
    }
    if (idx === 4 && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
      return "Enter a valid asking price or monthly rent greater than ₹0.";
    }
    if (idx === 6 && limits.requireCoverImage) {
      const photoCount = media.filter(
        (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
      ).length;
      if (photoCount === 0) {
        return "Upload at least one property photograph before continuing to review.";
      }
    }
    if (idx === 7) {
      if (title.trim().length < 10) {
        return "Listing title should be at least 10 characters long.";
      }
      if(title.trim().length>160)return "Listing title must not exceed 160 characters.";
      if(description.trim().length>6000)return "Description must not exceed 6000 characters.";
      if (description.trim().length < 30) {
        return "Provide a descriptive overview of at least 30 characters.";
      }
    }
    return null;
  }

  const isPaidBroker = (userContext.roles.includes("OWNER") || userContext.roles.includes("BROKER") || userContext.roles.includes("AGENCY_ADMIN")) && !userContext.roles.includes("SUPER_ADMIN");
  /** `automatic` saves an existing draft between steps, without a message when it works. */
  /** An owner's edit to a listing that has already been approved. It is paid for, so it never goes to checkout. */
  const editsPublished =
    userContext.activeRole === "OWNER" && ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"].includes(status);

  async function persistListing(mode: "DRAFT" | "SUBMIT", automatic = false) {
    if(mode==="SUBMIT"){for(let idx=0;idx<WIZARD_STEPS.length-1;idx++){const error=validateStepBeforeNext(idx);if(error){setStepIndex(idx);
    setStepError(error);return;}}}
    if(saving||submitting)return;
    const continueToCheckout = isPaidBroker && mode === "SUBMIT" && !editsPublished;
    // A submission would take a live listing offline. A plain save keeps it live and queues what needs a review.
    if (continueToCheckout || editsPublished) mode = "DRAFT";
    setStepError(null);
    setSaveMessage(null);

    const hasLocality = Boolean(localityId) || customLocalityName.trim().length >= 2;
    if (!cityId || !hasLocality || !propertyTypeId) {
      setStepError(
        "Complete Category, Subtype, City/Town, and Locality/Area before saving a draft."
      );
      return;
    }

    if (mode === "DRAFT") setSaving(true);
    else setSubmitting(true);
    const editsSent = editCountRef.current;
    setSaveFailed(true);

    try {
      const endpoint = propertyId
        ? `/api/account/properties/${encodeURIComponent(propertyId)}`
        : "/api/account/properties";
      const res = await fetch(endpoint, {
        method: propertyId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildPayload(mode)),
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStepError(body.message ?? "Could not save property listing.");
        return;
      }

      setPropertyId(body.id);
      setPropertySlug(body.slug);
      if (typeof body.referenceCode === "string") {
        setReferenceCode(body.referenceCode);
      }
      setVersion(body.version);
      setStatus(body.status);
      setSaveFailed(false);
      // Edits made while the request was on its way are still unsaved.
      if (editCountRef.current === editsSent) setIsDirty(false);

      if (automatic) return;
      if (continueToCheckout) {
        const entitlementResponse = await fetch(`/api/account/properties/${body.id}/listing-entitlement`, { cache: "no-store" });
        if (!entitlementResponse.ok) throw new Error("Your draft is saved. Open My Properties to check its listing payment before continuing.");
        const entitlement = await entitlementResponse.json();
        if(entitlement.blocked){setStepError(entitlement.message);return;}
        if (entitlement.paid) {
          const submitResponse = await fetch(`/api/account/properties/${body.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...buildPayload("SUBMIT"), id: body.id, expectedVersion: body.version }) });
          const submitted = await submitResponse.json();
          if (!submitResponse.ok) { setStepError(submitted.message ?? "The paid listing could not be submitted. Its payment is preserved."); return; }
          setVersion(submitted.version); setStatus(submitted.status); setSubmittedComplete(true);
          return;
        }
        const batchStorageKey=`property25-listing-batch:${userContext.roles.includes("OWNER")?"owner":"broker"}`;
        const savedBatchId = localStorage.getItem(batchStorageKey);
        let batchId: string | null = null;
        let ids: string[] = [body.id];
        if (savedBatchId && !userContext.roles.includes("OWNER")) {
          const existingRes = await fetch(`/api/listing-batches/${savedBatchId}`);
          if (existingRes.ok) {
            const existingBatch = await existingRes.json();
            if (!existingBatch.order && (existingBatch.propertyIds.includes(body.id) || existingBatch.propertyIds.length < existingBatch.pricing.maxProperties)) {
              batchId = savedBatchId;
              ids = [...new Set<string>([...existingBatch.propertyIds, body.id])];
            }
          }
        }
        const batchRes = await fetch(batchId ? `/api/listing-batches/${batchId}` : "/api/listing-batches", { method: batchId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyIds: ids }) });
        const batch = await batchRes.json();
        if (!batchRes.ok) throw new Error(batch.message ?? "Draft saved. Open listing checkout to continue.");
        localStorage.setItem(batchStorageKey, batch._id);
        window.location.assign(`/dashboard/${userContext.roles.includes("OWNER") ? "owner" : "broker"}/listing-checkout?batch=${batch._id}`);
      } else if (editsPublished) {
        setSaveMessage(
          body.hasPendingRevision
            ? "Changes sent for review. Your approved listing stays as it is until they are approved."
            : "Changes saved. They did not need a review."
        );
      } else if (mode === "SUBMIT") {
        setSubmittedComplete(true);
      } else {
        setSaveMessage(
          body.status === "PENDING_MODERATION"
            ? "Listing updated and placed into moderation review."
            : isAdminSession
              ? `Draft saved (v${body.version}). You can preview it right now or resume anytime from Property Management.`
              : `Draft saved (v${body.version}). You can safely resume anytime from your dashboard.`
        );
      }
    } catch(error) {
      setStepError(error instanceof Error ? error.message : "Network error while communicating with property25 server.");
    } finally {
      setSaving(false);
      setSubmitting(false);
    }
  }

  const isAdminSession =
    userContext.roles.includes("SUPER_ADMIN") ||
    userContext.roles.includes("ADMIN") ||
    userContext.roles.includes("MODERATOR");

  const dashboardHref = isAdminSession
    ? "/admin/properties"
    : userContext.roles.includes("BUILDER")
      ? "/dashboard/builder/properties"
      : userContext.roles.includes("BROKER") || userContext.roles.includes("AGENCY_ADMIN")
        ? "/dashboard/broker/properties"
        : "/dashboard/owner/properties";

  const previewHref = isAdminSession
    ? propertyId
      ? `/admin/properties/${propertyId}/preview`
      : propertySlug
        ? `/property/${propertySlug}?preview=true`
        : "/admin/properties"
    : userContext.activeRole === "OWNER" && propertyId
      ? `/dashboard/owner/properties/${propertyId}/preview`
      : `/dashboard/properties/${propertyId}/preview`;

  const previewData: PropertyListingPreviewData = {
    purpose,
    transactionType: legacyTxn,
    category: legacyCategory,
    propertyType: legacyType,
    categoryName: selectedCategory?.name,
    subtypeName: selectedSubtype?.name,
    cityName: selectedCity?.name,
    localityName: selectedLocality?.name || customLocalityName.trim() || undefined,
    societyName: societyName.trim() || undefined,
    pincode: pincode.trim() || undefined,
    title,
    price: numericPrice,
    priceFrequency,
    isPriceNegotiable,
    computedRateLabel,
    possessionStatus,
    reraNo,
    bedrooms: coreSpecs.bedrooms,
    bathrooms: coreSpecs.bathrooms,
    carpetAreaSqft: coreSpecs.carpetAreaSqft,
    builtUpAreaSqft: coreSpecs.builtUpAreaSqft,
    superBuiltUpAreaSqft: coreSpecs.superBuiltUpAreaSqft,
    plotAreaSqft: coreSpecs.plotAreaSqft,
    floorNumber: coreSpecs.floorNumber,
    totalFloors: coreSpecs.totalFloors,
    furnishingStatus: coreSpecs.furnishingStatus,
    facing: coreSpecs.facing,
    amenitiesCount: selectedAmenityIds.length,
    media,
    advertiserDisplayName: advertiserDisplayName || userContext.fullName,
    hasPrivateAddress: privateAddress.trim().length >= 5,
    hasDescription: description.trim().length >= 30,
  };

  const reviewCoverMedia = media.find((m) => m.isPrimary) ?? media[0] ?? null;

  function getCategoryIcon(legacyCat: string | null | undefined) {
    if (legacyCat === "RESIDENTIAL") return Home;
    if (legacyCat === "PLOT_LAND") return Landmark;
    if (legacyCat === "PG_COLIVING") return Users;
    return Building2;
  }

  function renderSaveStatePill() {
    return (
      <div
        data-testid="property-editor-save-state"
        aria-live="polite"
        className="flex items-center gap-2 text-xs"
      >
        {saving || submitting ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-subtle px-2.5 py-0.5 font-semibold text-primary">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>{submitting ? "Publishing..." : "Saving..."}</span>
          </span>
        ) : saveFailed ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 font-semibold text-destructive">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            <span>Not saved</span>
          </span>
        ) : isDirty ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>Unsaved changes</span>
          </span>
        ) : propertyId ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span>Saved{version ? ` · v${version}` : ""}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-warm/70 px-2.5 py-0.5 font-medium text-muted-foreground">
            New draft
          </span>
        )}
      </div>
    );
  }

  if (submittedComplete && propertyId) {
    return (
      <Card
        data-testid="wizard-submission-confirmation"
        className="mx-auto max-w-2xl overflow-hidden border-border bg-surface shadow-elevated"
      >
        <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
        <CardContent className="space-y-5 p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant={status === "ACTIVE" ? "success" : "warning"}>
                Status: {status.replaceAll("_", " ")}
              </Badge>
              {referenceCode ? (
                <Badge variant="outline" className="font-mono text-xs">
                  Ref: {referenceCode}
                </Badge>
              ) : null}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
              {status === "ACTIVE"
                ? "Property Published Live on property25"
                : cmsConfig.submissionSuccessHeading}
            </h2>
            {title.trim() ? (
              <p className="text-sm font-semibold text-foreground">{title.trim()}</p>
            ) : null}
            <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground">
              {status === "ACTIVE"
                ? "Your listing is now live across public property search, city discovery, and its own page."
                : cmsConfig.submissionSuccessBody}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild variant="primary" size="lg">
              <Link href={dashboardHref}>
                {isAdminSession ? "Back to Property Inventory" : "Manage My Properties"}
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href={previewHref}>
                <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Open Private Preview
              </Link>
            </Button>
            {propertySlug && status === "ACTIVE" ? (
              <Button asChild variant="secondary" size="lg">
                <Link href={`/property/${propertySlug}`}>View Live Public Page</Link>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      data-posting-form
      className="space-y-5 pb-24 sm:pb-6"
      onChange={() => setIsDirty(true)}
    >
      {/* Status & Private Preview Banner (Visible for existing drafts AND immediately after Save Draft) */}
      {propertyId ? (
        <div
          data-testid="wizard-saved-draft-banner"
          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle sm:flex-row sm:items-center"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <PropertyStatusBadge status={status} />
              <Badge variant="outline" className="font-mono text-xs">
                {referenceCode ? `Ref: ${referenceCode}` : "Draft"}
              </Badge>
            </div>
            {initialDraft?.moderationReason &&
              (status === "CHANGES_REQUESTED" || status === "REJECTED") ? (
              <p className="text-xs font-medium text-warning">
                Moderator note: {initialDraft.moderationReason}
              </p>
            ) : null}
            {status === "ACTIVE" && limits.reReviewOnCriticalEdit && userContext.activeRole !== "OWNER" ? (
              <p className="text-xs text-muted-foreground">
                If you change the price, title, category, location or photos of a live listing, it goes back for review and buyers see it again after approval.
              </p>
            ) : null}
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0 gap-1.5">
            <Link href={previewHref}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Private Preview</span>
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Mobile & Tablet Compact Top Progress Bar (Hidden on xl where vertical stepper rail shows) */}
      <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle xl:hidden">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-display font-bold text-primary tabular-nums">
              Step {stepIndex + 1} of {WIZARD_STEPS.length}
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="font-semibold text-foreground">
              {WIZARD_STEPS[stepIndex]?.shortLabel}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-primary tabular-nums">
            {Math.round(((stepIndex + 1) / WIZARD_STEPS.length) * 100)}%
          </span>
        </div>

        {/* Tablet Interactive Step Strip */}
        <div className="hidden items-center justify-between gap-1 overflow-x-auto sm:flex">
          {WIZARD_STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            const completed = idx < stepIndex;
            return (
              <button
                key={step.key}
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => {
                  navigateToStep(idx);
                }}
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-2 py-1.5 text-left transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : completed
                      ? "bg-warm text-foreground hover:bg-primary-subtle"
                      : "text-muted-foreground hover:bg-surface-muted"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    active
                      ? "bg-white text-primary"
                      : completed
                        ? "bg-primary text-white"
                        : "border border-border bg-surface text-muted-foreground"
                  )}
                >
                  {completed ? <Check className="h-3 w-3" /> : idx + 1}
                </span>
                <span className="truncate text-xs font-semibold">{step.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Progress Bar */}
        <div className="space-y-2 sm:hidden">
          <p className="truncate text-xs font-semibold text-foreground">
            {currentStepGuidance?.title ?? currentStep.shortLabel}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${((stepIndex + 1) / WIZARD_STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3-Zone Responsive Guided Wizard Grid (xl: Vertical Stepper | Form Workspace | Live Preview) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left Sticky Desktop Vertical Stepper Rail */}
        <aside
          aria-label="Listing progress steps"
          className="hidden xl:sticky xl:top-24 xl:col-span-3 xl:block"
        >
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/80 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                  Listing Studio
                </p>
                <p className="mt-0.5 text-xs font-semibold text-foreground tabular-nums">
                  Step {stepIndex + 1} of {WIZARD_STEPS.length}
                </p>
              </div>
              <span className="rounded-md bg-warm px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
                {Math.round(((stepIndex + 1) / WIZARD_STEPS.length) * 100)}%
              </span>
            </div>

            <nav aria-label="Wizard steps" className="space-y-1">
              {WIZARD_STEPS.map((step, idx) => {
                const active = idx === stepIndex;
                const completed = idx < stepIndex;
                return (
                  <button
                    key={step.key}
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => navigateToStep(idx)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : completed
                          ? "bg-warm/60 font-semibold text-foreground hover:bg-warm"
                          : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        active
                          ? "bg-white text-primary"
                          : completed
                            ? "bg-primary text-white"
                            : "border border-border bg-surface text-muted-foreground"
                      )}
                    >
                      {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                    <span className="truncate font-semibold">{step.shortLabel}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-border/80 pt-3 text-xs leading-relaxed text-muted-foreground">
              {propertyId && status === "DRAFT" ? (
                "Your draft is saved to your account each time you change step."
              ) : (
                <>
                  Nothing is saved until you choose{" "}
                  <strong className="font-semibold text-foreground">{editsPublished ? "Save changes" : "Save Draft"}</strong>.
                  {editsPublished ? "" : " After that, a draft saves each time you change step."}
                </>
              )}
            </div>
          </div>
        </aside>

        {/* Center Main Step Form Card */}
        <div
          ref={formTopRef}
          tabIndex={-1}
          className="scroll-mt-[calc(var(--public-header-offset,68px)+16px)] focus:outline-none xl:col-span-6"
        >
          <Card className="border-border bg-surface shadow-elevated">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      Step {stepIndex + 1} of {WIZARD_STEPS.length} · {currentStep.shortLabel}
                    </p>
                    {renderSaveStatePill()}
                  </div>
                  <CardTitle className="mt-1 font-display text-xl font-extrabold tracking-tight text-foreground">
                    {currentStepGuidance?.title ?? currentStep.shortLabel}
                  </CardTitle>
                  {currentStepGuidance?.subtitle ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {currentStepGuidance.subtitle}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <MobileListingPreviewDialog
                    data={previewData}
                    onJumpToStep={(idx) => navigateToStep(idx)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving || submitting}
                    onClick={() => void persistListing("DRAFT")}
                    className="gap-1.5"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>{saving ? "Saving…" : editsPublished ? "Save changes" : "Save Draft"}</span>
                  </Button>
                </div>
              </div>
              {currentStepGuidance?.helperTip ? (
                <p className="mt-3 inline-flex items-start gap-2 rounded-lg border border-border/80 bg-warm/70 px-3 py-2 text-xs leading-relaxed text-ink-slate">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{currentStepGuidance.helperTip}</span>
                </p>
              ) : null}
            </CardHeader>

        <CardContent className="space-y-6 p-5 sm:p-6">
          {stepError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-xs font-medium text-destructive sm:text-sm"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{stepError}</span>
            </div>
          ) : null}

          {saveMessage ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-xs font-medium text-success sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          ) : null}

          {/* STEP 1: LISTING PURPOSE */}
          {stepIndex === 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {(
                [
                  {
                    code: "BUY",
                    title: "Sell Property",
                    desc: "Outright residential apartment, house, villa, plot, commercial, or industrial sale.",
                    icon: Tag,
                  },
                  {
                    code: "RENT",
                    title: "Rent / PG Accommodation",
                    desc: "Monthly residential apartment, house, shop rental, or PG / co-living beds.",
                    icon: KeyRound,
                  },
                  {
                    code: "LEASE",
                    title: "Commercial / Land Lease",
                    desc: "Structured office, retail, coworking, warehouse, or industrial lease.",
                    icon: Briefcase,
                  },
                ] as const
              )
                .filter((opt) => limits.allowedPurposes.includes(opt.code))
                .map((opt) => {
                  const active = purpose === opt.code;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setPurpose(opt.code);
                        setCategoryId("");
                        setPropertyTypeId("");
                        if (opt.code === "BUY") setPriceFrequency("ONE_TIME");
                        else setPriceFrequency("MONTHLY");
                        setIsDirty(true);
                      }}
                      className={cn(
                        "flex flex-col items-start gap-2.5 rounded-2xl border p-5 text-left transition-all",
                        active
                          ? "border-primary bg-primary-subtle/50 ring-2 ring-primary"
                          : "border-border bg-surface hover:border-primary/40 hover:bg-warm/40"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-xl",
                            active
                              ? "bg-primary text-white"
                              : "bg-warm text-slate-blue-700"
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {active ? (
                          <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            {opt.code}
                          </Badge>
                        )}
                      </div>
                      <p className="font-display text-base font-bold text-foreground">
                        {opt.title}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
            </div>
          ) : null}

          {/* STEP 2: CATEGORY & SUBTYPE */}
          {stepIndex === 1 ? (
            <div className="space-y-6">
              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  1. Property Category
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {eligibleCategories.map((cat) => {
                    const active = selectedCategory?.id === cat.id;
                    const CatIcon = getCategoryIcon(cat.legacyCategory);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setCategoryId(cat.id);
                          setPropertyTypeId("");
                          setIsDirty(true);
                        }}
                        className={cn(
                          "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition",
                          active
                            ? "border-primary bg-primary-subtle/50 ring-1 ring-primary"
                            : "border-border bg-surface hover:border-primary/40 hover:bg-warm/40"
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <CatIcon
                            className={cn(
                              "h-4 w-4",
                              active ? "text-primary" : "text-slate-blue-700"
                            )}
                            aria-hidden="true"
                          />
                          {active ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          ) : null}
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  2. Exact Property Type / Subtype
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {eligibleSubtypes.map((pt) => {
                    const active = selectedSubtype?.id === pt.id;
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setPropertyTypeId(pt.id);
                          setIsDirty(true);
                        }}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm transition",
                          active
                            ? "border-primary bg-primary-subtle/50 font-semibold text-foreground ring-1 ring-primary"
                            : "border-border bg-surface hover:border-primary/40 hover:bg-warm/40"
                        )}
                      >
                        <span>{pt.name}</span>
                        {active ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {subtypeHint ? (
                <div className="rounded-xl border border-primary/20 bg-warm/70 p-4 text-xs leading-relaxed text-foreground">
                  <strong className="block font-semibold text-primary">
                    Guidance for {selectedSubtype?.name}:
                  </strong>
                  <span>{subtypeHint}</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* STEP 3: PAN-INDIA CASCADING LOCATION & PRIVATE ADDRESS */}
          {stepIndex === 2 ? (
            <div className="space-y-5">
              {locationError && <p role="alert" className="text-sm text-destructive">{locationError}</p>}
              {/* Row 1: State / Union Territory -> District -> Search City/Town */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="posting-state-select"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    State / Union Territory (All 36)
                  </label>
                  <select
                    id="posting-state-select"
                    value={selectedStateId}
                    disabled={loadingStates}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      setSelectedStateId(nextState);
                      setCityId("");
                      setSearchedCities([]);
                      setDistrictsList([]);
                      setLocalities([]);
                      setLocalitySearch("");
                      setLocationError(null);
                      setPincode("");
                      setSelectedDistrictId("");
                      setCitySearchQuery("");
                      setLocalityId("");
                      setCustomLocalityName("");
                      setSubLocalityId("");
                      setIsDirty(true);
                    }}
                    className="flex h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">{loadingStates ? "Loading states…" : "All India (Popular + Search Any Town)"}</option>
                    <optgroup label="States (28)">
                      {statesList
                        .filter((s) => s.type === "STATE")
                        .map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.cityCount})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="Union Territories (8)">
                      {statesList
                        .filter((s) => s.type === "UNION_TERRITORY")
                        .map((ut) => (
                          <option key={ut.id} value={ut.id}>
                            {ut.name} ({ut.cityCount})
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="posting-district-select"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    District (Optional Filter)
                  </label>
                  <select
                    id="posting-district-select"
                    value={selectedDistrictId}
                    disabled={!selectedStateId || districtsList.length === 0}
                    onChange={(e) => {
                      setSelectedDistrictId(e.target.value);
                      setCityId("");
                      setSearchedCities([]);
                      setLocalities([]);
                      setLocalityId("");
                      setCustomLocalityName("");
                      setSubLocalityId("");
                      setLocalitySearch("");
                      setPincode("");
                      setCitySearchQuery("");
                      setIsDirty(true);
                    }}
                    className="flex h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">
                      {selectedStateId
                        ? `All Districts (${districtsList.length})`
                        : "Choose State / UT first"}
                    </option>
                    {districtsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.cityCount})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="posting-city-search"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Search Any Indian City / Town / PIN
                  </label>
                  <Input
                    id="posting-city-search"
                    value={citySearchQuery}
                    onChange={(e) => setCitySearchQuery(e.target.value)}
                    placeholder="e.g., Ayodhya, Shimla, Kavaratti, 224123…"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="posting-city-select" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    City / Town * {loadingCities ? "(Searching…)" : `(${availableCityOptions.length} shown)`}
                  </label>
                  <Select
                    value={cityId}
                    onValueChange={(v) => {
                      setCityId(v);
                      setLocalityId("");
                      setCustomLocalityName("");
                      setSubLocalityId("");
                      // A city has many PIN codes, so the old one goes and none is guessed.
                      setPincode("");
                      setLocalitySearch("");
                      setLocalities([]);
                      setIsDirty(true);
                    }}
                  >
                    <SelectTrigger id="posting-city-select">
                      <SelectValue placeholder="Choose Indian city or town" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCityOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                          {c.districtName && c.districtName.toLowerCase() !== c.name.toLowerCase()
                            ? ` · ${c.districtName} Dist.`
                            : ""}
                          {c.stateName ? `, ${c.stateName}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="locality-filter"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Filter Existing Localities
                  </label>
                  <Input
                    id="locality-filter"
                    value={localitySearch}
                    onChange={(e) => setLocalitySearch(e.target.value)}
                    placeholder="Type locality or PIN code to filter…"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Verified Locality {localities.length > 0 ? "*" : "(Optional — or enter below)"}
                  </label>
                  <Select
                    value={localityId || "CUSTOM_NEW"}
                    onValueChange={(v) => {
                      if (v === "CUSTOM_NEW") {
                        setLocalityId("");
                      } else {
                        setLocalityId(v);
                        setCustomLocalityName("");
                      }
                      setSubLocalityId("");
                      setIsDirty(true);
                    }}
                    disabled={loadingLocalities}
                  >
                    <SelectTrigger aria-label="Verified Locality">
                      <SelectValue
                        placeholder={
                          loadingLocalities
                            ? "Loading localities…"
                            : localities.length > 0
                              ? "Select locality"
                              : "Enter locality / area name below"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CUSTOM_NEW">
                        + Enter locality / area / neighbourhood manually
                      </SelectItem>
                      {localities.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          {loc.name}
                          {loc.pincode ? ` (${loc.pincode})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {!localityId ? (
                  <div>
                    <label
                      htmlFor="custom-locality-name"
                      className="mb-1.5 block text-xs font-medium text-muted-foreground"
                    >
                      Locality / Area / Neighbourhood Name *
                    </label>
                    <Input
                      id="custom-locality-name"
                      value={customLocalityName}
                      onChange={(e) => {
                        setCustomLocalityName(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g., Civil Lines, Sector 4, Main Market, Ram Path"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      Sector / Sub-locality (Optional)
                    </label>
                    <Select
                      value={subLocalityId || "NONE"}
                      onValueChange={(v) =>
                        setSubLocalityId(v === "NONE" ? "" : v)
                      }
                      disabled={
                        !selectedLocality ||
                        !selectedLocality.subLocalities ||
                        selectedLocality.subLocalities.length === 0
                      }
                    >
                      <SelectTrigger aria-label="Sector / Sub-locality (Optional)">
                        <SelectValue placeholder="Select sub-locality" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">Not Specified</SelectItem>
                        {(selectedLocality?.subLocalities ?? []).map((sub) => (
                          <SelectItem key={sub.id} value={sub.id}>
                            {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="society-name"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Society / Building / Project Name
                  </label>
                  <Input
                    id="society-name"
                    value={societyName}
                    onChange={(e) => setSocietyName(e.target.value)}
                    placeholder="e.g. DLF Aralias / Cyber Park"
                  />
                </div>

                <div>
                  <label
                    htmlFor="location-pincode"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Indian PIN Code (6 Digits)
                  </label>
                  <Input
                    id="location-pincode"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 122002"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-warm/60 p-4">
                <label htmlFor="posting-private-address" className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Full Street / Flat Address (Private — Never Shown Publicly) *</span>
                </label>
                <textarea
                  id="posting-private-address"
                  rows={2}
                  value={privateAddress}
                  onChange={(e) => setPrivateAddress(e.target.value)}
                  placeholder="Unit/House no., Tower/Wing, Street or Landmark for moderation review only"
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Public pages show only City, Locality, Sector, and PIN code summary.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="coord-lat"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Latitude WGS84 (Optional)
                  </label>
                  <Input
                    id="coord-lat"
                    type="number"
                    step="0.000001"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="e.g. 28.4595"
                  />
                </div>
                <div>
                  <label
                    htmlFor="coord-lng"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Longitude WGS84 (Optional)
                  </label>
                  <Input
                    id="coord-lng"
                    type="number"
                    step="0.000001"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="e.g. 77.0266"
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* STEP 4: DYNAMIC SPECIFICATIONS */}
          {stepIndex === 3 ? (
            <div className="space-y-4">
              {prunedNotice ? (
                <div
                  role="status"
                  className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs font-medium text-warning"
                >
                  {prunedNotice}
                </div>
              ) : null}

              <DynamicPropertyFieldsStep
                transactionType={legacyTxn}
                category={legacyCategory}
                propertyType={legacyType}
                listingPurposeCode={purpose}
                resolvedFields={resolvedFields}
                loadingSchema={loadingSchema}
                coreSpecs={coreSpecs}
                onCoreSpecChange={(field, val) => {
                  setCoreSpecs((prev) => ({ ...prev, [field]: val }));
                  setIsDirty(true);
                }}
                dynamicValues={dynamicValues}
                onDynamicValueChange={(key, val) => {
                  setDynamicValues((prev) => ({ ...prev, [key]: val }));
                  setIsDirty(true);
                }}
              />
            </div>
          ) : null}

          {/* STEP 5: PRICING & AVAILABILITY */}
          {stepIndex === 4 ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="posting-price"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    {purpose === "BUY"
                      ? "Total Asking Price (INR) *"
                      : "Monthly Rent / Lease Tariff (INR) *"}
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="posting-price"
                      type="number"
                      min={1}
                      step="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder={purpose === "BUY" ? "e.g. 24500000" : "e.g. 45000"}
                      className="pl-9"
                    />
                  </div>
                  {numericPrice > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-warm/80 px-3 py-2 text-xs text-primary">
                      <span className="font-semibold tabular-nums">
                        Display Preview: {formatIndianPrice(numericPrice).compactFormatted} (
                        {formatIndianPrice(numericPrice).fullFormatted})
                      </span>
                      {computedRateLabel ? (
                        <Badge variant="outline" className="bg-surface text-foreground">
                          {computedRateLabel}
                        </Badge>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Payment Frequency
                  </label>
                  <Select
                    value={priceFrequency}
                    onValueChange={(v) =>
                      setPriceFrequency(v as "ONE_TIME" | "MONTHLY" | "YEARLY")
                    }
                  >
                    <SelectTrigger aria-label="Payment Frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ONE_TIME">One-Time Total Sale Price</SelectItem>
                      <SelectItem value="MONTHLY">Per Month</SelectItem>
                      <SelectItem value="YEARLY">Per Annum</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="posting-deposit"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Security Deposit (INR, Optional)
                  </label>
                  <Input
                    id="posting-deposit"
                    type="number"
                    min={0}
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    placeholder="e.g. 150000"
                  />
                </div>

                <div>
                  <label
                    htmlFor="posting-maintenance"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Monthly Maintenance Charges (INR, Optional)
                  </label>
                  <Input
                    id="posting-maintenance"
                    type="number"
                    min={0}
                    value={maintenanceMonthly}
                    onChange={(e) => setMaintenanceMonthly(e.target.value)}
                    placeholder="e.g. 5500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Possession / Construction Status
                  </label>
                  <Select
                    value={possessionStatus}
                    onValueChange={setPossessionStatus}
                  >
                    <SelectTrigger aria-label="Possession / Construction Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="READY_TO_MOVE">Ready to Move</SelectItem>
                      <SelectItem value="UNDER_CONSTRUCTION">Under Construction</SelectItem>
                      <SelectItem value="NEW_LAUNCH">New Launch</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="posting-available-from"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Available / Possession Date (Optional)
                  </label>
                  <Input
                    id="posting-available-from"
                    type="date"
                    value={availableFrom}
                    onChange={(e) => setAvailableFrom(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="posting-rera"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    RERA Registration Identifier (Optional)
                  </label>
                  <Input
                    id="posting-rera"
                    value={reraNo}
                    onChange={(e) => setReraNo(e.target.value)}
                    placeholder="e.g. HRERA-GGM-2025-1102"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-lg border border-border bg-surface-muted/35 px-3 py-2.5 text-sm">
                  <Checkbox
                    checked={isPriceNegotiable}
                    onCheckedChange={(v) => setIsPriceNegotiable(Boolean(v))}
                  />
                  <span>Quoted price is negotiable</span>
                </label>
              </div>
            </div>
          ) : null}

          {/* STEP 6: AMENITIES & HIGHLIGHTS */}
          {stepIndex === 5 ? (
            <div className="space-y-6">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Select Verified Property &amp; Society Amenities ({selectedAmenityIds.length} Selected)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {amenities.map((amenity) => {
                    const checked = selectedAmenityIds.includes(amenity.id);
                    return (
                      <label
                        key={amenity.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition",
                          checked
                            ? "border-primary bg-primary-subtle/50 font-semibold text-foreground"
                            : "border-border bg-surface hover:bg-warm/40"
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => {
                            setSelectedAmenityIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== amenity.id)
                                : [...prev, amenity.id]
                            );
                            setIsDirty(true);
                          }}
                        />
                        <div className="min-w-0">
                          <span className="block truncate">{amenity.name}</span>
                          <span className="block text-xs font-normal text-muted-foreground">
                            {amenity.category}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-surface-muted/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Quick Key Highlights (Optional, max 8)
                </p>
                <div className="flex gap-2">
                  <Input
                    value={newHighlight}
                    maxLength={120}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    placeholder="e.g. Walking distance to Sector 55 Rapid Metro"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!newHighlight.trim() || highlightsText.length >= 8}
                    onClick={() => {
                      if (!newHighlight.trim()) return;
                      setHighlightsText((prev) => [...prev, newHighlight.trim()]);
                      setNewHighlight("");
                      setIsDirty(true);
                    }}
                    className="gap-1 shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </Button>
                </div>
                {highlightsText.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {highlightsText.map((txt, idx) => (
                      <Badge key={`${txt}-${idx}`} variant="secondary" className="gap-1.5 py-1">
                        <span>{txt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setHighlightsText((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove highlight"
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* STEP 7: PERSISTENT MEDIA UPLOADER */}
          {stepIndex === 6 ? (
            <PropertyMediaUploader
              media={media}
              onChange={(next) => {
                setMedia(next);
                setIsDirty(true);
              }}
              storageStatus={storageStatus}
              limits={limits}
              guidanceTitle={cmsConfig.uploadGuidanceTitle}
              guidanceBody={cmsConfig.uploadGuidanceBody}
            />
          ) : null}

          {/* STEP 8: DESCRIPTION & ADVERTISER INFO */}
          {stepIndex === 7 ? (
            <div className="space-y-5">
              {isPaidBroker && !userContext.roles.includes("OWNER") && <ListingDocumentationEditor propertyId={propertyId ?? null} />}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="posting-title"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Property Headline / Title (Min 10 characters) *
                  </label>
                  <span
                    className={cn(
                      "font-mono text-xs tabular-nums",
                      title.trim().length >= 10 ? "text-emerald-700" : "text-muted-foreground"
                    )}
                  >
                    {title.length}/160
                  </span>
                </div>
                <Input
                  id="posting-title"
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`e.g. ${coreSpecs.bedrooms ? `${coreSpecs.bedrooms} BHK ` : ""
                    }${selectedSubtype?.name ?? "Property"} in ${selectedLocality?.name ?? ""
                    }, ${selectedCity?.name ?? ""}`}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="posting-description"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Detailed Property Description (Min 30 characters) *
                  </label>
                  <span
                    className={cn(
                      "font-mono text-xs tabular-nums",
                      description.trim().length >= 30
                        ? "text-emerald-700"
                        : "text-muted-foreground"
                    )}
                  >
                    {description.length}/6000
                  </span>
                </div>
                <textarea
                  id="posting-description"
                  rows={5}
                  maxLength={6000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe layout, natural sunlight, ventilation, parking, nearby arterial corridors, and possession readiness accurately..."
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-surface-muted/30 p-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="advertiser-name"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Public Advertiser Display Name
                  </label>
                  <Input
                    id="advertiser-name"
                    value={advertiserDisplayName}
                    onChange={(e) => setAdvertiserDisplayName(e.target.value)}
                    placeholder={userContext.fullName}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Enquiry &amp; Contact Preference
                  </label>
                  <Select
                    value={contactPreference}
                    onValueChange={(v) =>
                      setContactPreference(
                        v as "PLATFORM_ENQUIRY" | "BUSINESS_PHONE" | "CALLBACK_ONLY"
                      )
                    }
                  >
                    <SelectTrigger aria-label="Enquiry and Contact Preference">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PLATFORM_ENQUIRY">
                        property25 Verified Platform Messaging
                      </SelectItem>
                      <SelectItem value="CALLBACK_ONLY">
                        Callback Requests Only
                      </SelectItem>
                      <SelectItem value="BUSINESS_PHONE">
                        Verified Business Desk Only
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {userContext.organizations.length > 0 ? (
                  <div className="sm:col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Authorized Agency / Builder Organization
                      </label>
                      <Select
                        value={organizationId || "PERSONAL"}
                        onValueChange={(v) => {
                          setOrganizationId(v === "PERSONAL" ? "" : v);
                          setAssignedToUserId("");
                        }}
                      >
                        <SelectTrigger aria-label="Authorized Agency / Builder Organization">
                          <SelectValue placeholder="Post under personal account" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PERSONAL">
                            Personal Account ({userContext.fullName})
                          </SelectItem>
                          {userContext.organizations.map((org) => (
                            <SelectItem
                              key={org.id}
                              value={org.id}
                              disabled={org.status !== "VERIFIED"}
                            >
                              {org.name} ({org.status})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {selectedOrg &&
                      selectedOrg.status === "VERIFIED" &&
                      selectedOrg.members &&
                      selectedOrg.members.length > 0 ? (
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                          Assign Listing to Agency Agent (Optional)
                        </label>
                        <Select
                          value={assignedToUserId || "UNASSIGNED"}
                          onValueChange={(v) =>
                            setAssignedToUserId(v === "UNASSIGNED" ? "" : v)
                          }
                        >
                          <SelectTrigger aria-label="Assign Listing to Agency Agent (Optional)">
                            <SelectValue placeholder="Leave unassigned for now" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UNASSIGNED">
                              Leave unassigned for now
                            </SelectItem>
                            {selectedOrg.members.map((member) => (
                              <SelectItem key={member.userId} value={member.userId}>
                                {member.fullName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* STEP 9: REVIEW & SUBMIT */}
          {stepIndex === 8 ? (
            <div className="space-y-5">
              {/* Highlighted Listing Summary Banner */}
              <div className="grid grid-cols-1 gap-5 rounded-2xl border border-border bg-warm/60 p-5 md:grid-cols-12">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-muted md:col-span-5">
                  {reviewCoverMedia ? (
                    <Image
                      src={reviewCoverMedia.url}
                      alt={reviewCoverMedia.altText || title || "Property preview"}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 40vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                      No photo uploaded yet
                    </div>
                  )}
                </div>

                <div className="space-y-3 md:col-span-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-primary px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-white">
                      {purpose}
                    </span>
                    <Badge variant="outline">
                      {selectedCategory?.name} · {selectedSubtype?.name}
                    </Badge>
                    <Badge variant="secondary">{media.length} Media Files</Badge>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
                    {title || `${selectedSubtype?.name ?? "Property"} Listing Preview`}
                  </h3>

                  <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>
                      {[selectedLocality?.name || customLocalityName.trim(), selectedCity?.name]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </p>

                  <p className="font-display text-2xl font-extrabold text-foreground tabular-nums">
                    {numericPrice > 0
                      ? `${formatIndianPrice(numericPrice).compactFormatted}${purpose !== "BUY" ? " / mo" : ""}`
                      : "Price Pending"}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-ink-slate">
                    {listingKind.isResidential && coreSpecs.bedrooms ? (
                      <span className="rounded bg-surface px-2 py-0.5">{coreSpecs.bedrooms} BHK</span>
                    ) : null}
                    {!listingKind.isPlot && coreSpecs.carpetAreaSqft ? (
                      <span className="rounded bg-surface px-2 py-0.5">
                        {coreSpecs.carpetAreaSqft} sq.ft. Carpet
                      </span>
                    ) : null}
                    {listingKind.isPlot && coreSpecs.plotAreaSqft ? (
                      <span className="rounded bg-surface px-2 py-0.5">
                        {coreSpecs.plotAreaSqft} sq.ft. Plot
                      </span>
                    ) : null}
                    <span className="rounded bg-surface px-2 py-0.5">
                      {selectedAmenityIds.length} Amenities
                    </span>
                    <span className="rounded bg-surface px-2 py-0.5">
                      By {advertiserDisplayName || userContext.fullName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Structured Section-by-Section Review with Direct Edit Jump Buttons */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    label: "Purpose & Category",
                    value: `${purpose} · ${selectedCategory?.name ?? "—"} · ${selectedSubtype?.name ?? "—"}`,
                    targetStep: 1,
                  },
                  {
                    label: "Location & Privacy",
                    value: `${[societyName.trim(), selectedLocality?.name || customLocalityName.trim(), selectedCity?.name, pincode.trim()].filter(Boolean).join(", ") || "Pending"} (Private address saved)`,
                    targetStep: 2,
                  },
                  {
                    label: "Specifications",
                    value:
                      [
                        listingKind.isResidential && coreSpecs.bedrooms ? `${coreSpecs.bedrooms} BHK` : null,
                        !listingKind.isPlot && coreSpecs.carpetAreaSqft ? `${coreSpecs.carpetAreaSqft} sq.ft. Carpet` : null,
                        listingKind.isPlot && coreSpecs.plotAreaSqft ? `${coreSpecs.plotAreaSqft} sq.ft. Plot` : null,
                        coreSpecs.facing ? `${coreSpecs.facing.replaceAll("_", " ")} Facing` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Core specifications captured",
                    targetStep: 3,
                  },
                  {
                    label: "Pricing & Possession",
                    value: `${numericPrice > 0 ? formatIndianPrice(numericPrice).compactFormatted : "Pending"}${isPriceNegotiable ? " (Negotiable)" : ""} · ${possessionStatus.replaceAll("_", " ")}`,
                    targetStep: 4,
                  },
                  {
                    label: "Amenities & Media",
                    value: `${selectedAmenityIds.length} amenities · ${media.length} media file(s)`,
                    targetStep: 6,
                  },
                  {
                    label: "Headline & Contact",
                    value: `${advertiserDisplayName || userContext.fullName} · ${contactPreference.replaceAll("_", " ")}`,
                    targetStep: 7,
                  },
                ].map((section) => (
                  <div
                    key={section.label}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                        {section.label}
                      </p>
                      <p className="text-xs leading-relaxed text-foreground">
                        {section.value}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit ${section.label}`}
                      onClick={() => navigateToStep(section.targetStep)}
                      className="h-7 shrink-0 gap-1 px-2 text-xs font-semibold text-primary hover:bg-primary-subtle"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                  </div>
                ))}
              </div>

              {/* Honest Checkout, Moderation & Privacy Disclosure */}
              <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-foreground">
                    {isAdminSession
                      ? "Direct Super Admin Publication & Privacy Guarantee"
                      : editsPublished
                      ? "Saving changes to an approved listing"
                      : isPaidBroker
                        ? userContext.roles.includes("OWNER")
                          ? "Owner Listing Checkout (₹99 / 30 days) & Moderation Review"
                          : "Broker Batch Checkout (₹25 / listing · min 5) & Moderation Review"
                        : "Moderation & Privacy Guarantee"}
                  </p>
                  <p className="mt-0.5">
                    {isAdminSession
                      ? "Authorized Super Admin submissions publish directly to the live property25 marketplace. Private street address and direct contact credentials are never published on public pages."
                      : editsPublished
                      ? "Changes to the title, description, price, bedrooms, property type, location or photos are reviewed first. The approved version stays as it is until then. Your listing period does not change."
                      : isPaidBroker
                        ? userContext.roles.includes("OWNER")
                          ? "Continuing saves your draft and opens the ₹99 / 30-day owner listing checkout (or submits directly if already paid). After checkout, listings enter our moderation verification queue before going live."
                          : "Continuing saves your draft and adds it to your ₹25 / listing broker checkout batch (minimum 5 listings = ₹125 per batch). After checkout, listings enter our moderation verification queue before going live."
                        : "Submitting places your listing in the moderator verification queue. Private street address and direct contact credentials are never published on public pages."}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Wizard Navigation Controls */}
          {/* Phones use the bar fixed to the bottom of the screen instead. */}
          <div className="hidden flex-wrap items-center justify-between gap-3 border-t border-border pt-4 sm:flex">
            <Button
              type="button"
              variant="outline"
              disabled={stepIndex === 0 || saving || submitting}
              onClick={() => {
                setStepError(null);
                setStepIndex((prev) => Math.max(0, prev - 1));
              }}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {stepIndex < WIZARD_STEPS.length - 1 ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    navigateToStep(Math.min(WIZARD_STEPS.length - 1, stepIndex + 1));
                  }}
                  className="gap-1.5"
                >
                  <span>Next Step</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={submitting || saving}
                  onClick={() => void persistListing("SUBMIT")}
                  className="gap-2 font-semibold shadow-subtle"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>
                    {editsPublished
                      ? "Save changes"
                      : isPaidBroker
                      ? userContext.roles.includes("OWNER")
                        ? "Save & continue"
                        : "Save & add to listing batch"
                      : cmsConfig.ctaButtonLabel}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
        </div>

        {/* Right Sticky Desktop Live Preview + Completeness Column */}
        <aside
          aria-label="Live property listing preview"
          className="hidden space-y-4 xl:sticky xl:top-24 xl:col-span-3 xl:block"
        >
          <PropertyListingPreview
            data={previewData}
            onJumpToStep={(idx) => navigateToStep(idx)}
          />
          <ListingCompletenessIndicator
            data={previewData}
            requireCoverImage={limits.requireCoverImage}
            onJumpToStep={(idx) => navigateToStep(idx)}
          />
        </aside>
      </div>

      {/* Bottom Sticky Mobile Navigation — Safe-Area & 44px Touch Ergonomics */}
      <div
        data-testid="mobile-wizard-action-bar"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-2 border-t border-border bg-surface/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-elevated backdrop-blur-sm sm:hidden"
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 px-3"
          disabled={stepIndex === 0}
          onClick={() => {
            setStepError(null);
            setStepIndex((prev) => Math.max(0, prev - 1));
          }}
        >
          Back
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-11 px-2.5 font-semibold text-primary"
          disabled={saving}
          onClick={() => void persistListing("DRAFT")}
        >
          {saving ? "Saving..." : editsPublished ? "Save changes" : "Save Draft"}
        </Button>
        {stepIndex < WIZARD_STEPS.length - 1 ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="h-11 px-4 font-semibold"
            onClick={() => {
              navigateToStep(Math.min(WIZARD_STEPS.length - 1, stepIndex + 1));
            }}
          >
            Next
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="h-11 px-4 font-semibold"
            disabled={submitting || saving}
            onClick={() => void persistListing("SUBMIT")}
          >
            {submitting || saving
              ? "Saving..."
              : editsPublished
                ? "Save changes"
              : isPaidBroker
                ? userContext.roles.includes("OWNER")
                  ? "Continue"
                  : "Add to batch"
                : "Submit"}
          </Button>
        )}
      </div>
    </div>
  );
}
