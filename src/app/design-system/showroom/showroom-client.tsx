"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Compass,
  Filter,
  Heart,
  Home,
  LayoutGrid,
  List,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Phase08CardMatrix } from "./phase08-card-matrix";
import { Phase24WizardPreview } from "./phase24-wizard-preview";
import {
  Container,
  PageShell,
  ResponsiveGrid,
  Section,
} from "@/design-system/foundations/layout";
import type { DensityMode } from "@/design-system/tokens/semantic";
import { AccordionGroup } from "@/components/ui/accordion-group";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FormField } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { OtpInputGroup } from "@/components/ui/otp-input-group";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchableCombobox, type ComboboxOptionItem } from "@/components/ui/searchable-combobox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AvatarSkeleton,
  FormSkeleton,
  GallerySkeleton,
  PropertyCardSkeleton,
  TextSkeleton,
} from "@/components/ui/skeleton-patterns";
import {
  AreaInput,
  CurrencyInput,
  PasswordInput,
  PhoneInput,
  SearchInputField,
  TextareaWithCounter,
} from "@/components/ui/specialized-inputs";
import { Switch } from "@/components/ui/switch";
import {
  EmptyTableRow,
  SortableTableHead,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TableSkeleton,
  type SortDirection,
} from "@/components/ui/table";
import { Toaster } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";
import {
  AdvancedFilterPanelFoundation,
  BudgetRange,
  ConfigurationSelector,
  FilterChipBar,
  FilterGroup,
  TransactionTabs,
  type AppliedFilterChip,
  type BudgetMode,
  type BudgetRangeValue,
  type MarketplaceTransactionCategory,
  type ResidentialConfigValue,
} from "@/components/filters";
import { EnquiryFormFoundation, FileUploadFoundation } from "@/components/forms";
import {
  AccountMenuTrigger,
  ContactIdentity,
  DiscoveryCarousel,
  DiscoveryGrid,
  FullscreenGallery,
  ImageCarousel,
  LocationTriggerButton,
  MarketplaceNavLink,
  MarketplaceSectionHeader,
  MegaMenuPanel,
  MobileNavItem,
  NavigationCta,
  PropertyCardBadgeSlot,
  PropertyCardBody,
  PropertyCardFooter,
  PropertyCardLocation,
  PropertyCardMedia,
  PropertyCardMeta,
  PropertyCardRoot,
  PropertyCardTitle,
  PropertyCardWishlistSlot,
  PropertyImage,
  PropertyPrice,
  PropertySpecificationList,
  ShareButton,
  WishlistButton,
  type PropertyMediaItem,
} from "@/components/marketplace";
import {
  MarketplaceLocationAutocomplete,
  type MarketplaceLocationOption,
} from "@/components/search/marketplace-location-autocomplete";

const SHOWROOM_SECTIONS = [
  { id: "buttons", label: "Buttons" },
  { id: "inputs", label: "Inputs & Forms" },
  { id: "selection", label: "Selection" },
  { id: "search", label: "Location Search" },
  { id: "filters", label: "Property Filters" },
  { id: "navigation", label: "Navigation" },
  { id: "overlays", label: "Overlays" },
  { id: "media", label: "Media & Gallery" },
  { id: "marketplace", label: "Marketplace Cards" },
  { id: "enquiry-upload", label: "Enquiry & Upload" },
  { id: "feedback", label: "Feedback & Data" },
  { id: "layout", label: "Layout & Density" },
] as const;

const ILLUSTRATIVE_LOCATIONS: readonly MarketplaceLocationOption[] = [
  { id: "loc-blr", name: "Bengaluru", secondaryContext: "Karnataka · Metro City", entityType: "CITY", citySlug: "bengaluru" },
  { id: "loc-wf", name: "Whitefield", secondaryContext: "East Bengaluru, Karnataka", entityType: "LOCALITY", citySlug: "bengaluru", localitySlug: "whitefield" },
  { id: "loc-sarjapur", name: "Sarjapur Road", secondaryContext: "South-East Bengaluru, Karnataka", entityType: "LOCALITY", citySlug: "bengaluru", localitySlug: "sarjapur-road" },
  { id: "loc-sec62", name: "Sector 62", secondaryContext: "Noida, Uttar Pradesh", entityType: "SECTOR", citySlug: "noida", localitySlug: "sector-62" },
  { id: "loc-dlf", name: "Golf Course Road Residences", secondaryContext: "Sector 42, Gurugram (Illustrative Project)", entityType: "PROJECT", citySlug: "gurugram" },
  { id: "loc-worli", name: "Worli Sea Face", secondaryContext: "South Mumbai, Maharashtra", entityType: "LOCALITY", citySlug: "mumbai", localitySlug: "worli" },
];

const PROPERTY_TYPE_OPTIONS: readonly ComboboxOptionItem[] = [
  { value: "APARTMENT", label: "Residential Apartment", description: "Multi-storey flats & gated communities", group: "Residential" },
  { value: "VILLA", label: "Independent Villa", description: "Private gated villas & duplex homes", group: "Residential" },
  { value: "BUILDER_FLOOR", label: "Independent Builder Floor", description: "Low-rise independent floor units", group: "Residential" },
  { value: "COMMERCIAL_OFFICE", label: "Grade-A Office Space", description: "Bare-shell or fitted workspaces", group: "Commercial" },
  { value: "RETAIL_SHOP", label: "High-Street Retail Shop", description: "Ground floor & mall retail storefronts", group: "Commercial" },
  { value: "RESIDENTIAL_PLOT", label: "Residential Plot / Land", description: "Freehold & plotted developments", group: "Land & Plots" },
];

const ILLUSTRATIVE_GALLERY: readonly PropertyMediaItem[] = [
  {
    id: "img-1",
    url: "/images/categories/residential-apartments.jpg",
    alt: "Illustrative residential apartment towers and landscaped court",
    caption: "Residential Apartment Facade (Illustrative Fixture)",
  },
  {
    id: "img-2",
    url: "/images/categories/commercial-offices.jpg",
    alt: "Illustrative Grade-A commercial office complex",
    caption: "Commercial Business Park Elevation (Illustrative Fixture)",
  },
  {
    id: "img-3",
    url: "/images/categories/independent-villas.jpg",
    alt: "Illustrative contemporary residential villa exterior",
    caption: "Independent Villa Elevation (Illustrative Fixture)",
  },
  {
    id: "img-4",
    url: "/images/categories/land-plots.jpg",
    alt: "Illustrative plotted residential development green corridor",
    caption: "Plotted Development Layout (Illustrative Fixture)",
  },
];

const ILLUSTRATIVE_TABLE_ROWS = [
  { id: "row-1", title: "3 BHK Lake-View Residence (Illustrative)", locality: "Whitefield, Bengaluru", priceInr: 24_800_000, areaSqft: 1620, status: "Available" },
  { id: "row-2", title: "2 BHK Corner Apartment (Illustrative)", locality: "Sarjapur Road, Bengaluru", priceInr: 11_400_000, areaSqft: 1185, status: "Pending" },
  { id: "row-3", title: "Grade-A Fitted Office Floor (Illustrative)", locality: "Cyber City, Gurugram", priceInr: 42_500_000, areaSqft: 3400, status: "Featured" },
] as const;

function ShowroomPanel({
  id,
  eyebrow,
  title,
  description,
  badge,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-20 overflow-visible rounded-xl border border-border bg-surface shadow-subtle"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-t-xl border-b border-border bg-warm px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
            {eyebrow}
          </p>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
            {title}
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        </div>
        {badge ? <Badge variant="secondary">{badge}</Badge> : null}
      </div>
      <div className="space-y-6 p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function ComponentShowroomClient() {
  const [wizardOnlyMode, setWizardOnlyMode] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("preview") === "wizard") {
        setWizardOnlyMode(true);
      }
    }
  }, []);

  // Interactive state across showroom sections
  const [wishlistDemo, setWishlistDemo] = React.useState(false);
  const [mapActive, setMapActive] = React.useState(false);
  const [searchText, setSearchText] = React.useState("Whitefield");
  const [otpCode, setOtpCode] = React.useState("4829");
  const [transactionTab, setTransactionTab] = React.useState<MarketplaceTransactionCategory>("BUY");
  const [viewMode, setViewMode] = React.useState<"list" | "grid" | "map">("grid");
  const [budgetMode, setBudgetMode] = React.useState<BudgetMode>("SALE");
  const [budgetValue, setBudgetValue] = React.useState<BudgetRangeValue>({
    min: 5_000_000,
    max: 25_000_000,
  });
  const [selectedConfigs, setSelectedConfigs] = React.useState<ResidentialConfigValue[]>([
    "2_BHK",
    "3_BHK",
  ]);
  const [filterCategory, setFilterCategory] = React.useState<"RESIDENTIAL" | "COMMERCIAL">("RESIDENTIAL");
  const [appliedChips, setAppliedChips] = React.useState<AppliedFilterChip[]>([
    { id: "c-loc", category: "Location", label: "Whitefield" },
    { id: "c-bhk", category: "Config", label: "2 & 3 BHK" },
    { id: "c-budget", category: "Budget", label: "₹50 L – ₹2.5 Cr" },
    { id: "c-status", category: "Status", label: "Ready to Move" },
  ]);
  const [amenitySearch, setAmenitySearch] = React.useState("");
  const [selectedAmenities, setSelectedAmenities] = React.useState<string[]>(["Covered Parking", "Power Backup"]);
  const [selectedLocations, setSelectedLocations] = React.useState<MarketplaceLocationOption[]>([
    ILLUSTRATIVE_LOCATIONS[1]!,
  ]);
  const [galleryOpen, setGalleryOpen] = React.useState(false);
  const [galleryStartIndex, setGalleryStartIndex] = React.useState(0);
  const [card1Saved, setCard1Saved] = React.useState(true);
  const [card2Saved, setCard2Saved] = React.useState(false);
  const [sortDir, setSortDir] = React.useState<SortDirection>("none");
  const [showTableSkeleton, setShowTableSkeleton] = React.useState(false);
  const [density, setDensity] = React.useState<DensityMode>("comfortable");
  const [smsAlerts, setSmsAlerts] = React.useState(true);
  const [filterStatusNotice, setFilterStatusNotice] = React.useState("");

  const fetchMockLocations = React.useCallback(
    async (query: string, signal: AbortSignal): Promise<readonly MarketplaceLocationOption[]> => {
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, 120);
        signal.addEventListener("abort", () => {
          window.clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
      const q = query.trim().toLowerCase();
      return ILLUSTRATIVE_LOCATIONS.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.secondaryContext.toLowerCase().includes(q)
      );
    },
    []
  );

  const sortedTableRows = React.useMemo(() => {
    const copy = [...ILLUSTRATIVE_TABLE_ROWS];
    if (sortDir === "asc") copy.sort((a, b) => a.priceInr - b.priceInr);
    if (sortDir === "desc") copy.sort((a, b) => b.priceInr - a.priceInr);
    return copy;
  }, [sortDir]);

  const cycleSort = () => {
    setSortDir((prev) => (prev === "none" ? "asc" : prev === "asc" ? "desc" : "none"));
  };

  const amenitiesList = ["Covered Parking", "Power Backup", "Lift", "24x7 Security", "Clubhouse", "Rainwater Harvesting"];
  const filteredAmenities = amenitiesList.filter((item) =>
    item.toLowerCase().includes(amenitySearch.trim().toLowerCase())
  );

  const filterGroupsContent = (
    <>
      <FilterGroup
        title="Property Budget"
        selectedCount={budgetValue.min || budgetValue.max ? 1 : 0}
        onClear={() => setBudgetValue({})}
      >
        <BudgetRange
          mode={budgetMode}
          value={budgetValue}
          onValueChange={setBudgetValue}
          showClearButton={false}
        />
      </FilterGroup>
      <FilterGroup
        title="Configuration (BHK)"
        selectedCount={selectedConfigs.length}
        onClear={() => setSelectedConfigs([])}
      >
        <ConfigurationSelector
          category={filterCategory}
          value={selectedConfigs}
          onValueChange={setSelectedConfigs}
        />
        {filterCategory === "COMMERCIAL" ? (
          <p className="text-xs text-muted-foreground">
            Residential BHK controls automatically hide for Commercial listings.
          </p>
        ) : null}
      </FilterGroup>
      <FilterGroup
        title="Amenities"
        selectedCount={selectedAmenities.length}
        onClear={() => setSelectedAmenities([])}
        searchable
        searchPlaceholder="Find amenity..."
        searchQuery={amenitySearch}
        onSearchQueryChange={setAmenitySearch}
        scrollable
      >
        <div className="space-y-2.5">
          {filteredAmenities.map((amenity) => {
            const checked = selectedAmenities.includes(amenity);
            return (
              <label key={amenity} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-foreground">
                <Checkbox
                  checked={checked}
                  onCheckedChange={(val) =>
                    setSelectedAmenities((prev) =>
                      val === true ? [...prev, amenity] : prev.filter((a) => a !== amenity)
                    )
                  }
                />
                <span>{amenity}</span>
              </label>
            );
          })}
        </div>
      </FilterGroup>
    </>
  );

  if (wizardOnlyMode) {
    return <Phase24WizardPreview />;
  }

  return (
    <PageShell density={density} className="property25-theme min-h-screen bg-background text-foreground">
      {/* Top Showroom Header */}
      <header className="border-b-2 border-primary bg-inverse text-inverse-foreground">
        <Container width="wide" className="py-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogo variant="dark" />
              <Badge variant="warm" className="hidden sm:inline-flex">
                Dev-Only Production Showroom
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="compact" leadingIcon={<ArrowLeft />} className="border-inverse-foreground/25 bg-inverse-foreground/10 text-inverse-foreground hover:bg-inverse-foreground/20">
                <Link href="/design-system">Token Foundation</Link>
              </Button>
              <Button asChild variant="secondary" size="compact">
                <Link href="/">Public Marketplace</Link>
              </Button>
            </div>
          </div>

          <div className="mt-5 max-w-3xl space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-warm">
              Phase 05 / 50 · Production Reusable UI Component System
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-inverse-foreground sm:text-4xl">
              Property25 Component Showroom
            </h1>
            <p className="text-sm leading-relaxed text-inverse-foreground/80">
              Live React 19 + Tailwind 3.4 production components consuming Phase 04 semantic tokens.
              All sample listings, locations, and contacts below are clearly labeled illustrative fixtures.
            </p>
          </div>
        </Container>
      </header>

      {/* Sticky Section Navigator */}
      <nav
        aria-label="Showroom component categories"
        className="sticky top-0 z-[var(--layer-header,40)] border-b border-border bg-surface/95 backdrop-blur-sm"
      >
        <Container width="wide" className="py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SHOWROOM_SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="inline-flex min-h-9 shrink-0 items-center rounded-md px-3 text-xs font-semibold text-slate-blue-700 transition-colors hover:bg-primary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {sec.label}
              </a>
            ))}
          </div>
        </Container>
      </nav>

      <main className="py-8 sm:py-10">
        <Container width="wide" className="space-y-8">
          {/* 01. Buttons & IconButtons */}
          <ShowroomPanel
            id="buttons"
            eyebrow="01 · Layer 1 Actions"
            title="Buttons & Icon Buttons"
            description="Burgundy Prime primary actions, Slate Blue secondary actions, restrained borders, zero layout shift on loading, and WCAG 44px touch targets."
            badge="src/components/ui/button.tsx"
          >
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Variants</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary">Primary (Burgundy)</Button>
                <Button variant="secondary">Secondary (Slate Blue)</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="text">Text Action</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="link">Link Style</Button>
                <Button variant="primary" disabled>Disabled</Button>
                <Button variant="primary" loading loadingText="Saving...">Save Listing</Button>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Sizes &amp; Marketplace IconButtons</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary" size="compact">Compact 36px</Button>
                <Button variant="primary" size="default">Default 44px</Button>
                <Button variant="primary" size="lg">Large 48px</Button>
                <Button variant="primary" size="search" leadingIcon={<Search />}>Search CTA 52px</Button>
                <IconButton
                  label={wishlistDemo ? "Remove from wishlist" : "Save property"}
                  tooltip={wishlistDemo ? "Saved" : "Save property"}
                  variant="outline"
                  shape="circle"
                  active={wishlistDemo}
                  onClick={() => setWishlistDemo((p) => !p)}
                >
                  <Heart className={wishlistDemo ? "fill-primary text-primary" : undefined} />
                </IconButton>
                <IconButton
                  label="Toggle map view"
                  tooltip="Map discovery"
                  variant="outline"
                  active={mapActive}
                  onClick={() => setMapActive((p) => !p)}
                >
                  <MapIcon />
                </IconButton>
                <IconButton label="Share property" tooltip="Share" variant="ghost">
                  <Share2 />
                </IconButton>
                <IconButton label="Open menu" variant="outline">
                  <Menu />
                </IconButton>
                <IconButton label="Close panel" variant="ghost" size="compact">
                  <X />
                </IconButton>
              </div>
            </div>
          </ShowroomPanel>

          {/* 02. Inputs, FormField Composition & OTP */}
          <ShowroomPanel
            id="inputs"
            eyebrow="02 · Layer 1 Forms"
            title="Inputs, FormField Composition, Textarea & 6-Slot OTP"
            description="Accessible label association, +91 mobile prefix, INR currency, sq.ft. area measurement, password reveal, live character counter, and 320px-safe OTP."
            badge="field.tsx · specialized-inputs.tsx · otp-input-group.tsx"
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                <FormField id="sr-name" label="Property Title" required description="Include BHK, locality, and landmark for stronger search discovery.">
                  <Input id="sr-name" placeholder="e.g. 3 BHK Lake-View Residence, Whitefield" />
                </FormField>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField id="sr-phone" label="Mobile / WhatsApp" required>
                    <PhoneInput id="sr-phone" placeholder="9876543210" />
                  </FormField>
                  <FormField id="sr-pass" label="Account Password">
                    <PasswordInput id="sr-pass" defaultValue="Property25!" />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField id="sr-price" label="Expected Price (INR)">
                    <CurrencyInput id="sr-price" placeholder="12500000" currencyLabel="INR" />
                  </FormField>
                  <FormField id="sr-area" label="Carpet Area">
                    <AreaInput id="sr-area" placeholder="1480" unit="sq.ft." />
                  </FormField>
                </div>

                <FormField id="sr-err" label="Email (Error State)" error="Enter a valid work or personal email address.">
                  <Input id="sr-err" defaultValue="invalid@" aria-invalid="true" aria-describedby="sr-err-error" />
                </FormField>
              </div>

              <div className="space-y-4">
                <FormField id="sr-search" label="Search Input with Clear">
                  <SearchInputField
                    id="sr-search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onClear={() => setSearchText("")}
                    placeholder="Filter projects or localities..."
                  />
                </FormField>

                <FormField id="sr-otp" label="6-Digit SMS Verification Code" description="Supports full-code paste, Backspace/Arrow navigation, and mobile one-time-code autofill.">
                  <OtpInputGroup
                    id="sr-otp"
                    value={otpCode}
                    onValueChange={setOtpCode}
                  />
                </FormField>

                <FormField id="sr-desc" label="Property Description">
                  <TextareaWithCounter
                    id="sr-desc"
                    maxLength={400}
                    defaultValue="East-facing corner apartment overlooking the central landscaped park with two covered car parking bays."
                  />
                </FormField>
              </div>
            </div>
          </ShowroomPanel>

          {/* 03. Selection Controls, Transaction Tabs & Segmented Control */}
          <ShowroomPanel
            id="selection"
            eyebrow="03 · Layer 2 Selection"
            title="Transaction Tabs, Segmented Controls, Select, Checkbox, Radio & Switch"
            description="Semantic tab and radio interactions with clear active state contrast beyond color alone."
            badge="transaction-tabs.tsx · segmented-control.tsx"
          >
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Marketplace Transaction Tabs</p>
                <TransactionTabs
                  value={transactionTab}
                  onValueChange={setTransactionTab}
                  showIcons
                />
                <p className="text-xs text-muted-foreground">
                  Selected category: <strong className="text-foreground">{transactionTab}</strong>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">View Mode Segmented Control</p>
                  <SegmentedControl
                    ariaLabel="Property listing view mode"
                    value={viewMode}
                    onValueChange={setViewMode}
                    options={[
                      { value: "list", label: "List", icon: <List /> },
                      { value: "grid", label: "Grid", icon: <LayoutGrid /> },
                      { value: "map", label: "Map", icon: <MapIcon /> },
                    ]}
                  />
                </div>

                <FormField id="sr-select" label="Furnishing Status (Grouped Select)">
                  <Select defaultValue="SEMI_FURNISHED">
                    <SelectTrigger id="sr-select">
                      <SelectValue placeholder="Select furnishing" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Residential</SelectLabel>
                        <SelectItem value="UNFURNISHED">Unfurnished</SelectItem>
                        <SelectItem value="SEMI_FURNISHED">Semi-Furnished</SelectItem>
                        <SelectItem value="FULLY_FURNISHED">Fully Furnished</SelectItem>
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Commercial</SelectLabel>
                        <SelectItem value="BARE_SHELL">Bare Shell</SelectItem>
                        <SelectItem value="WARM_SHELL">Warm Shell</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </FormField>

                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Binary Preferences</p>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                    <label htmlFor="sr-sms-switch" className="cursor-pointer text-sm font-medium text-foreground">
                      Instant price-drop alerts
                    </label>
                    <Switch id="sr-sms-switch" checked={smsAlerts} onCheckedChange={setSmsAlerts} />
                  </div>
                  <RadioGroup defaultValue="OWNER" className="flex flex-wrap gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                      <RadioGroupItem value="OWNER" />
                      <span>Direct Owner</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                      <RadioGroupItem value="BROKER" />
                      <span>Broker</span>
                    </label>
                  </RadioGroup>
                </div>
              </div>
            </div>
          </ShowroomPanel>

          {/* 04. Search & Location Autocomplete */}
          <ShowroomPanel
            id="search"
            eyebrow="04 · Layer 3 Search"
            title="Marketplace Location Autocomplete & Searchable Combobox"
            description="Debounced async search with AbortController stale-response cancellation, grouped suggestions, multi-location chips, and keyboard navigation."
            badge="marketplace-location-autocomplete.tsx · searchable-combobox.tsx"
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <FormField
                label="Location Autocomplete (Multi-Chip · Illustrative Localities)"
                description="Try typing 'Whitefield', 'Sector', or 'Worli'. Press Backspace to remove chips or Escape to close."
              >
                <MarketplaceLocationAutocomplete
                  fetchSuggestions={fetchMockLocations}
                  recentSearches={[ILLUSTRATIVE_LOCATIONS[0]!, ILLUSTRATIVE_LOCATIONS[2]!]}
                  selectedLocations={selectedLocations}
                  onSelectedLocationsChange={setSelectedLocations}
                />
              </FormField>

              <FormField
                label="Grouped Property Type Combobox"
                description="Keyboard Arrow/Enter searchable combobox across Residential, Commercial, and Land categories."
              >
                <SearchableCombobox
                  options={PROPERTY_TYPE_OPTIONS}
                  defaultValue="APARTMENT"
                  ariaLabel="Select property type"
                  placeholder="Search property type..."
                />
              </FormField>
            </div>
          </ShowroomPanel>

          {/* 05. Property Filters Workbench */}
          <ShowroomPanel
            id="filters"
            eyebrow="05 · Layer 3 Filters"
            title="Budget Filter, BHK Configuration, Filter Chips & Advanced Filter Panel"
            description="Separate Indian Sale (Lakhs/Crores) vs. Monthly Rent domains, category-guarded BHK selector, keyboard-removable chips, and shared desktop sidebar / mobile sheet architecture."
            badge="src/components/filters/*"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <SegmentedControl
                  ariaLabel="Budget transaction mode"
                  size="compact"
                  value={budgetMode}
                  onValueChange={(next) => {
                    setBudgetMode(next);
                    setBudgetValue(
                      next === "RENT"
                        ? { min: 20_000, max: 60_000 }
                        : { min: 5_000_000, max: 25_000_000 }
                    );
                  }}
                  options={[
                    { value: "SALE", label: "Buy (₹ L / Cr)" },
                    { value: "RENT", label: "Rent (₹/mo)" },
                  ]}
                />
                <SegmentedControl
                  ariaLabel="Filter category guard"
                  size="compact"
                  value={filterCategory}
                  onValueChange={setFilterCategory}
                  options={[
                    { value: "RESIDENTIAL", label: "Residential" },
                    { value: "COMMERCIAL", label: "Commercial (Hides BHK)" },
                  ]}
                />
              </div>

              <AdvancedFilterPanelFoundation
                presentation="sheet"
                triggerLabel="Open Mobile Filter Sheet"
                activeCount={appliedChips.length}
                onApply={() => setFilterStatusNotice("Applied draft filters from mobile sheet.")}
                onReset={() => {
                  setBudgetValue({});
                  setSelectedConfigs([]);
                  setSelectedAmenities([]);
                  setFilterStatusNotice("Reset filters.");
                }}
              >
                {filterGroupsContent}
              </AdvancedFilterPanelFoundation>
            </div>

            <FilterChipBar
              chips={appliedChips}
              onRemoveChip={(id) => setAppliedChips((prev) => prev.filter((c) => c.id !== id))}
              onClearAll={() => setAppliedChips([])}
            />

            {filterStatusNotice ? (
              <p role="status" className="text-xs font-semibold text-slate-blue-700">
                {filterStatusNotice}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
              <AdvancedFilterPanelFoundation
                presentation="sidebar"
                activeCount={selectedConfigs.length + selectedAmenities.length}
                onApply={() => setFilterStatusNotice("Applied desktop sidebar filter draft.")}
                onReset={() => {
                  setBudgetValue({});
                  setSelectedConfigs([]);
                  setSelectedAmenities([]);
                  setFilterStatusNotice("Cleared sidebar filters.");
                }}
              >
                {filterGroupsContent}
              </AdvancedFilterPanelFoundation>

              <div className="space-y-4 rounded-xl border border-border bg-warm/45 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Standalone Filter Controls Preview
                </p>
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="mb-3 text-sm font-bold text-foreground">
                    Indian Currency BudgetRange ({budgetMode === "RENT" ? "Monthly Rental" : "Purchase"})
                  </p>
                  <BudgetRange
                    mode={budgetMode}
                    value={budgetValue}
                    onValueChange={setBudgetValue}
                  />
                </div>
                <div className="rounded-lg border border-border bg-surface p-4">
                  <p className="mb-3 text-sm font-bold text-foreground">
                    Property Configuration Selector
                  </p>
                  <ConfigurationSelector
                    category={filterCategory}
                    value={selectedConfigs}
                    onValueChange={setSelectedConfigs}
                  />
                  {filterCategory === "COMMERCIAL" ? (
                    <p className="text-xs text-muted-foreground">
                      Suppressed automatically because category is set to COMMERCIAL.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </ShowroomPanel>

          {/* 06. Navigation Foundations */}
          <ShowroomPanel
            id="navigation"
            eyebrow="06 · Layer 3 Navigation (Phase 06 Ready)"
            title="Global Navigation Foundations, Mega Menu Panel, Breadcrumbs & Pagination"
            description="Reusable header building blocks prepared for Phase 06 without mutating the active production header yet."
            badge="navigation-foundations.tsx · breadcrumb.tsx · pagination.tsx"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <LocationTriggerButton cityLabel="Bengaluru" />
                <MarketplaceNavLink href="#navigation" active>Buy</MarketplaceNavLink>
                <MarketplaceNavLink href="#navigation">Rent</MarketplaceNavLink>
                <MarketplaceNavLink href="#navigation">Commercial</MarketplaceNavLink>
                <MarketplaceNavLink href="#navigation">New Projects</MarketplaceNavLink>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AccountMenuTrigger label="Aarav" roleTag="Owner" />
                <NavigationCta href="/post-property" badgeText="₹99" />
              </div>
            </div>

            <MegaMenuPanel
              columns={[
                {
                  heading: "Popular Residential",
                  links: [
                    { label: "Apartments & Flats", href: "/search?intent=BUY&propertyType=APARTMENT", description: "Gated communities & multi-storey flats" },
                    { label: "Independent Villas", href: "/search?intent=BUY&propertyType=VILLA", description: "Private gated villas & duplex homes" },
                    { label: "Residential Plots", href: "/search?intent=BUY&propertyType=RESIDENTIAL_PLOT", description: "Freehold plots & layouts" },
                  ],
                },
                {
                  heading: "Discover by Readiness",
                  links: [
                    { label: "Ready to Move Homes", href: "/search?intent=BUY&possession=READY_TO_MOVE" },
                    { label: "New Launch Projects", href: "/projects" },
                    { label: "Compare Localities", href: "/localities/compare" },
                  ],
                },
              ]}
              featuredCallout={{
                eyebrow: "Property Owners",
                title: "List directly with transparent fees",
                description: "Publish verified property details, photos, and direct contact preferences cleanly.",
                href: "/post-property",
                ctaLabel: "Explore Posting Workflow",
              }}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Mobile Navigation Items</p>
                <MobileNavItem href="/search?intent=BUY" label="Buy Residential Homes" description="Apartments, villas & builder floors" icon={<Home />} active />
                <MobileNavItem href="/search?intent=COMMERCIAL" label="Commercial Spaces" description="Offices, shops & warehouses" icon={<Building2 />} />
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface-muted/40 p-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Breadcrumb Path</p>
                  <Breadcrumb>
                    <BreadcrumbList>
                      <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem><BreadcrumbLink href="/cities">Bengaluru</BreadcrumbLink></BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem><BreadcrumbPage>Whitefield 3 BHK</BreadcrumbPage></BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">Pagination</p>
                  <Pagination className="justify-start">
                    <PaginationContent>
                      <PaginationItem><PaginationPrevious href="#navigation" /></PaginationItem>
                      <PaginationItem><PaginationLink href="#navigation">1</PaginationLink></PaginationItem>
                      <PaginationItem><PaginationLink href="#navigation" isActive>2</PaginationLink></PaginationItem>
                      <PaginationItem><PaginationLink href="#navigation">3</PaginationLink></PaginationItem>
                      <PaginationItem><PaginationEllipsis /></PaginationItem>
                      <PaginationItem><PaginationNext href="#navigation" /></PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              </div>
            </div>
          </ShowroomPanel>

          {/* 07. Overlays & Disclosures */}
          <ShowroomPanel
            id="overlays"
            eyebrow="07 · Layer 2 Overlays"
            title="Dialog, Sheet, Bottom Drawer, Popover, DropdownMenu, Tooltip & Accordion"
            description="Built exclusively on accessible @radix-ui/* primitives with keyboard Escape dismissal, focus trapping, and focus restoration."
            badge="dialog · sheet · drawer · popover · dropdown-menu · accordion-group"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="primary">Open Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Schedule Site Visit (Illustrative)</DialogTitle>
                    <DialogDescription>
                      Focus is trapped inside this Radix Dialog and restored cleanly on Escape or Close.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="rounded-lg border border-border bg-warm p-3.5 text-sm text-foreground">
                    3 BHK Lake-View Residence · Whitefield, Bengaluru (Illustrative Fixture)
                  </div>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                    <DialogClose asChild><Button variant="primary">Confirm Time</Button></DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="secondary">Open Side Sheet</Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle>Mobile Navigation Sheet</SheetTitle>
                    <SheetDescription>Accessible slide-over container for menus and filters.</SheetDescription>
                  </SheetHeader>
                  <div className="mt-5 space-y-2">
                    <MobileNavItem href="#navigation" label="Explore Buy Listings" icon={<Home />} />
                    <MobileNavItem href="#navigation" label="Explore New Projects" icon={<Compass />} />
                  </div>
                </SheetContent>
              </Sheet>

              <Drawer>
                <DrawerTrigger asChild>
                  <Button variant="outline">Open Bottom Drawer</Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Quick Sort Order</DrawerTitle>
                    <DrawerDescription>Touch-safe bottom sheet with safe-area padding.</DrawerDescription>
                  </DrawerHeader>
                  <div className="my-4 space-y-2 text-sm text-foreground">
                    <p className="rounded-md border border-primary bg-primary-subtle px-3 py-2 font-semibold text-primary">Relevance (Recommended)</p>
                    <p className="rounded-md border border-border px-3 py-2">Price: Low to High</p>
                    <p className="rounded-md border border-border px-3 py-2">Newest Listings First</p>
                  </div>
                  <DrawerFooter>
                    <DrawerClose asChild><Button variant="primary">Done</Button></DrawerClose>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" leadingIcon={<Filter />}>Budget Popover</Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                  <p className="mb-2 font-display text-sm font-bold text-foreground">Quick Budget</p>
                  <BudgetRange mode="SALE" value={budgetValue} onValueChange={setBudgetValue} />
                </PopoverContent>
              </Popover>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <AccountMenuTrigger label="Account Menu" roleTag="Broker" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel>Illustrative Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem><User className="mr-2 size-4" /> Profile Overview</DropdownMenuItem>
                    <DropdownMenuItem><SlidersHorizontal className="mr-2 size-4" /> Saved Searches</DropdownMenuItem>
                    <DropdownMenuItem><Settings className="mr-2 size-4" /> Preferences</DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 size-4" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="compact">Hover / Focus Tooltip</Button>
                  </TooltipTrigger>
                  <TooltipContent>Carpet area excludes external walls and common shafts.</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <AccordionGroup
              type="single"
              defaultValue={["faq-1"]}
              items={[
                {
                  id: "faq-1",
                  title: "What is the difference between Carpet Area and Super Built-up Area?",
                  subtitle: "Specification guidance",
                  content: "Carpet area is the net usable floor area inside apartment walls as mandated under RERA, whereas super built-up area includes proportionate common spaces.",
                },
                {
                  id: "faq-2",
                  title: "How are RERA and verification badges displayed on Property25?",
                  content: "Status badges render strictly from verified database records; unverified listings never receive synthetic trust tags.",
                },
              ]}
            />
          </ShowroomPanel>

          {/* 08. Property Image, Carousel & Fullscreen Lightbox */}
          <ShowroomPanel
            id="media"
            eyebrow="08 · Layer 3 Media & Galleries"
            title="PropertyImage, ImageCarousel & Accessible FullscreenGallery"
            description="Aspect-locked media preventing layout shift, honest missing-photo fallback, keyboard & swipe carousel, and Radix Dialog lightbox."
            badge="src/components/marketplace/property-media.tsx"
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ImageCarousel
                  images={ILLUSTRATIVE_GALLERY}
                  onOpenFullscreen={(idx) => {
                    setGalleryStartIndex(idx);
                    setGalleryOpen(true);
                  }}
                />
              </div>
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Honest Missing-Photo Fallback
                </p>
                <PropertyImage
                  src={null}
                  alt="Property awaiting verified photographs"
                  fallbackLabel="Owner photographs pending upload"
                  className="rounded-xl border border-border"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Missing images never fall back to unrelated stock architecture photographs presented as genuine inventory.
                </p>
              </div>
            </div>

            <FullscreenGallery
              images={ILLUSTRATIVE_GALLERY}
              open={galleryOpen}
              onOpenChange={setGalleryOpen}
              initialIndex={galleryStartIndex}
              title="Whitefield Lake-View Residence (Illustrative)"
            />
          </ShowroomPanel>

          {/* 09. Marketplace Card Foundations, Pricing, Specs & Actions */}
          <ShowroomPanel
            id="marketplace"
            eyebrow="09 · Layer 3 Marketplace Composites"
            title="Composable Property Cards (Grid, Horizontal List, Compact Map), Pricing, Specs & Contact Identity"
            description="Asset-aware specifications for Residential Sale, Monthly Rent, Commercial Office, and Land/Plots—clearly labeled illustrative fixtures."
            badge="src/components/marketplace/*"
          >
            <DiscoveryGrid columns={3}>
              {/* Residential Sale Card */}
              <PropertyCardRoot layout="grid">
                <PropertyCardMedia>
                  <PropertyImage
                    src={ILLUSTRATIVE_GALLERY[0]?.url}
                    alt="3 BHK Lake-View Residence Whitefield"
                    hoverZoom
                  />
                  <PropertyCardBadgeSlot>
                    <Badge variant="success" className="bg-surface/95">Ready to Move</Badge>
                  </PropertyCardBadgeSlot>
                  <PropertyCardWishlistSlot>
                    <WishlistButton
                      saved={card1Saved}
                      propertyTitle="3 BHK Lake-View Residence"
                      onToggle={(next) => setCard1Saved(next)}
                    />
                  </PropertyCardWishlistSlot>
                </PropertyCardMedia>
                <PropertyCardBody>
                  <PropertyCardMeta>
                    <span>Residential · Sale</span>
                    <span>Illustrative</span>
                  </PropertyCardMeta>
                  <PropertyPrice amountInr={24_800_000} pricePerSqft={15_308} />
                  <PropertyCardTitle>3 BHK Lake-View Residence, Whitefield</PropertyCardTitle>
                  <PropertyCardLocation>ITPL Main Road, Whitefield, Bengaluru</PropertyCardLocation>
                  <PropertySpecificationList
                    category="RESIDENTIAL"
                    items={[
                      { key: "bhk", label: "Bedrooms", value: "3 BHK", icon: "bedrooms" },
                      { key: "area", label: "Carpet Area", value: "1,620 sq.ft.", icon: "area" },
                      { key: "bath", label: "Bathrooms", value: "3 Baths", icon: "bathrooms" },
                      { key: "park", label: "Parking", value: "2 Covered", icon: "parking" },
                    ]}
                  />
                  <PropertyCardFooter>
                    <ContactIdentity name="Rohan Kulkarni" roleLabel="Property Owner" size="sm" isVerified />
                    <ShareButton title="3 BHK Lake-View Residence" url="https://property25-new-476a7f.vercel.app/" variant="icon" size="compact" />
                  </PropertyCardFooter>
                </PropertyCardBody>
              </PropertyCardRoot>

              {/* Commercial Office Card (Omits BHK automatically!) */}
              <PropertyCardRoot layout="grid">
                <PropertyCardMedia>
                  <PropertyImage
                    src={ILLUSTRATIVE_GALLERY[1]?.url}
                    alt="Grade-A Commercial Office Gurugram"
                    hoverZoom
                  />
                  <PropertyCardBadgeSlot>
                    <Badge variant="info" className="bg-surface/95">Grade-A Office</Badge>
                  </PropertyCardBadgeSlot>
                  <PropertyCardWishlistSlot>
                    <WishlistButton
                      saved={card2Saved}
                      propertyTitle="Grade-A Fitted Office"
                      onToggle={(next) => setCard2Saved(next)}
                    />
                  </PropertyCardWishlistSlot>
                </PropertyCardMedia>
                <PropertyCardBody>
                  <PropertyCardMeta>
                    <span>Commercial · Lease</span>
                    <span>Illustrative</span>
                  </PropertyCardMeta>
                  <PropertyPrice
                    amountInr={285_000}
                    transactionType="RENT"
                    depositInr={1_710_000}
                    maintenanceMonthlyInr={18_500}
                  />
                  <PropertyCardTitle>3,400 sq.ft. Fitted Commercial Office Floor</PropertyCardTitle>
                  <PropertyCardLocation>DLF Cyber City, Gurugram</PropertyCardLocation>
                  <PropertySpecificationList
                    category="COMMERCIAL"
                    items={[
                      { key: "bhk-ignored", label: "Bedrooms", value: "3 BHK", icon: "bedrooms" },
                      { key: "type", label: "Asset", value: "Fitted Office", icon: "commercial" },
                      { key: "area", label: "Super Area", value: "3,400 sq.ft.", icon: "area" },
                      { key: "floor", label: "Floor", value: "11th of 18", icon: "floor" },
                    ]}
                  />
                  <PropertyCardFooter>
                    <ContactIdentity name="Apex Realty Desk" roleLabel="Broker" size="sm" />
                    <Button variant="secondary" size="compact">Details</Button>
                  </PropertyCardFooter>
                </PropertyCardBody>
              </PropertyCardRoot>

              {/* Land / Plot Card (Project Price Range & Plot Specs) */}
              <PropertyCardRoot layout="grid">
                <PropertyCardMedia>
                  <PropertyImage
                    src={ILLUSTRATIVE_GALLERY[3]?.url}
                    alt="Freehold Residential Plot Sarjapur"
                    hoverZoom
                  />
                  <PropertyCardBadgeSlot>
                    <Badge variant="featured" className="bg-surface/95">Plotted Development</Badge>
                  </PropertyCardBadgeSlot>
                </PropertyCardMedia>
                <PropertyCardBody>
                  <PropertyCardMeta>
                    <span>Plots &amp; Land</span>
                    <span>Illustrative</span>
                  </PropertyCardMeta>
                  <PropertyPrice amountInr={13_500_000} maxAmountInr={29_500_000} />
                  <PropertyCardTitle>Meridian Greens Freehold Corner Plots</PropertyCardTitle>
                  <PropertyCardLocation>Sarjapur Road, Bengaluru</PropertyCardLocation>
                  <PropertySpecificationList
                    category="PLOTS_LAND"
                    items={[
                      { key: "plot", label: "Plot Area", value: "2,400 sq.ft.", icon: "plot" },
                      { key: "facing", label: "Facing", value: "East Facing", icon: "facing" },
                      { key: "road", label: "Road", value: "40 ft Road", icon: "area" },
                    ]}
                  />
                  <PropertyCardFooter>
                    <ContactIdentity name="Meridian Developers" roleLabel="Builder" size="sm" isVerified verifiedLabel="RERA Recorded" />
                  </PropertyCardFooter>
                </PropertyCardBody>
              </PropertyCardRoot>
            </DiscoveryGrid>

            {/* Horizontal List Card + Compact Map Preview */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                Horizontal SRP List Layout &amp; Compact Map Preview Card
              </p>
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
                <PropertyCardRoot layout="list">
                  <PropertyCardMedia layout="list">
                    <PropertyImage
                      src={ILLUSTRATIVE_GALLERY[2]?.url}
                      alt="4 BHK Sea-View Sky Residence Worli"
                      aspect="fill"
                    />
                    <PropertyCardBadgeSlot>
                      <Badge variant="featured" className="bg-surface/95">Featured</Badge>
                    </PropertyCardBadgeSlot>
                  </PropertyCardMedia>
                  <PropertyCardBody layout="list">
                    <PropertyCardMeta>
                      <span>Residential · Apartment · Ready to Move</span>
                      <span>Illustrative List Layout</span>
                    </PropertyCardMeta>
                    <PropertyPrice amountInr={148_500_000} pricePerSqft={67_500} size="lg" />
                    <PropertyCardTitle>4 BHK Sea-View Sky Residence, Worli</PropertyCardTitle>
                    <PropertyCardLocation>Upper Worli, South Mumbai, Maharashtra</PropertyCardLocation>
                    <PropertySpecificationList
                      variant="detail"
                      category="RESIDENTIAL"
                      items={[
                        { key: "bhk", label: "Configuration", value: "4 BHK", icon: "bedrooms" },
                        { key: "area", label: "Carpet Area", value: "2,200 sq.ft.", icon: "area" },
                        { key: "floor", label: "Floor", value: "38th of 72", icon: "floor" },
                        { key: "facing", label: "Orientation", value: "West Facing", icon: "facing" },
                      ]}
                    />
                    <PropertyCardFooter>
                      <ContactIdentity name="Ananya Deshmukh" roleLabel="Broker" subtitle="South Mumbai Desk" size="sm" />
                      <div className="flex items-center gap-2">
                        <ShareButton title="4 BHK Sky Residence" url="https://property25-new-476a7f.vercel.app/" size="compact" />
                        <Button variant="primary" size="compact">Contact Advertiser</Button>
                      </div>
                    </PropertyCardFooter>
                  </PropertyCardBody>
                </PropertyCardRoot>

                <PropertyCardRoot layout="compact" highlighted>
                  <PropertyCardMedia layout="compact">
                    <PropertyImage src={ILLUSTRATIVE_GALLERY[0]?.url} alt="Map preview card" aspect="16/9" />
                  </PropertyCardMedia>
                  <PropertyCardBody layout="compact">
                    <PropertyPrice amountInr={8_500_000} size="sm" />
                    <PropertyCardTitle className="text-sm">2 BHK Park Facing Flat (Map Peek)</PropertyCardTitle>
                    <PropertyCardLocation>Sector 62, Noida · Illustrative</PropertyCardLocation>
                    <PropertySpecificationList
                      items={[
                        { key: "bhk", label: "BHK", value: "2 BHK", icon: "bedrooms" },
                        { key: "area", label: "Area", value: "1,120 sq.ft.", icon: "area" },
                      ]}
                    />
                  </PropertyCardBody>
                </PropertyCardRoot>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                Discovery Horizontal Carousel Rail (Zero Document Overflow)
              </p>
              <DiscoveryCarousel ariaLabel="Illustrative locality discovery">
                {ILLUSTRATIVE_LOCATIONS.map((loc) => (
                  <div
                    key={loc.id}
                    className="w-[240px] shrink-0 snap-start rounded-xl border border-border bg-warm p-4"
                  >
                    <div className="flex items-center gap-2 text-slate-blue-700">
                      <MapPin className="size-4" aria-hidden="true" />
                      <span className="text-[11px] font-bold uppercase tracking-wider">{loc.entityType}</span>
                    </div>
                    <p className="mt-2 font-display text-base font-bold text-foreground">{loc.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{loc.secondaryContext}</p>
                  </div>
                ))}
              </DiscoveryCarousel>
            </div>
          </ShowroomPanel>

          {/* 10. Enquiry Form & File Upload Foundations */}
          <ShowroomPanel
            id="enquiry-upload"
            eyebrow="10 · Layer 3 Conversion & Media Forms"
            title="Contact / Enquiry Form Foundation & File Upload Foundation"
            description="Zod validation, un-preselected consent, duplicate-submission lock, and client-validated local file preview without submitting to production APIs."
            badge="src/components/forms/*"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-5">
                <EnquiryFormFoundation
                  subjectLabel="3 BHK Lake-View Residence, Whitefield (Illustrative)"
                  onSubmitEnquiry={async () => {
                    await new Promise((r) => window.setTimeout(r, 250));
                  }}
                />
              </div>

              <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    Property Media Upload Foundation
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Desktop drag-and-drop and mobile picker with strict MIME/size/count checks (local preview only).
                  </p>
                </div>
                <FileUploadFoundation />
              </div>
            </div>
          </ShowroomPanel>

          {/* 11. Feedback, Badges, Skeletons & Data Table */}
          <ShowroomPanel
            id="feedback"
            eyebrow="11 · Layer 2 Feedback & Data Display"
            title="Toasts, Semantic Badges, Dimension-Matched Skeletons, Empty/Error States & Sortable Table"
            description="Actionable recovery states and future-dashboard operational table foundations."
            badge="toast · badge · skeleton-patterns · empty-state · error-state · table"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                size="compact"
                onClick={() =>
                  toast({
                    title: "Property saved",
                    description: "Added to your shortlist (showroom simulation).",
                  })
                }
              >
                Trigger Success Toast
              </Button>
              <Button
                variant="destructive"
                size="compact"
                onClick={() =>
                  toast({
                    variant: "destructive",
                    title: "Unable to complete action",
                    description: "Please check your connection and try again.",
                  })
                }
              >
                Trigger Error Toast
              </Button>
              <Badge variant="success">Verified</Badge>
              <Badge variant="info">New Launch</Badge>
              <Badge variant="featured">Featured</Badge>
              <Badge variant="warning">Pending</Badge>
              <Badge variant="destructive">Rejected</Badge>
              <Badge variant="category">Ready to Move</Badge>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <EmptyState
                title="No matching properties in this budget"
                description="Try widening your budget range or removing one locality filter to explore nearby residential options."
                actions={<Button variant="outline" size="compact">Reset Filters</Button>}
              />
              <ErrorState
                title="Unable to load search results"
                description="Your selected filters are preserved safely. Check your connection and retry."
                code="ERR_SEARCH_TIMEOUT"
                onRetry={() => toast({ title: "Retrying search..." })}
                retryLabel="Retry Search"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <PropertyCardSkeleton />
              <FormSkeleton fields={3} />
              <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
                <AvatarSkeleton withLabel />
                <TextSkeleton lines={4} />
                <GallerySkeleton />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Operational Table Foundation (Future Dashboards &amp; Comparison)
                </p>
                <Button
                  variant="outline"
                  size="compact"
                  onClick={() => setShowTableSkeleton((p) => !p)}
                >
                  {showTableSkeleton ? "Show Data Rows" : "Preview TableSkeleton"}
                </Button>
              </div>

              {showTableSkeleton ? (
                <TableSkeleton columns={4} rows={3} />
              ) : (
                <div className="overflow-hidden rounded-lg border border-border bg-surface">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <SortableTableHead>Listing (Illustrative)</SortableTableHead>
                        <SortableTableHead>Locality</SortableTableHead>
                        <SortableTableHead sortDirection={sortDir} onSort={cycleSort}>
                          Price (Click to Sort)
                        </SortableTableHead>
                        <SortableTableHead>Status</SortableTableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedTableRows.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-semibold text-foreground">{row.title}</TableCell>
                          <TableCell className="text-muted-foreground">{row.locality}</TableCell>
                          <TableCell>
                            <PropertyPrice amountInr={row.priceInr} size="sm" />
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                row.status === "Featured"
                                  ? "featured"
                                  : row.status === "Pending"
                                    ? "warning"
                                    : "success"
                              }
                            >
                              {row.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {sortedTableRows.length === 0 ? <EmptyTableRow colSpan={4} /> : null}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </ShowroomPanel>

          {/* 12. Layout & Density Foundations */}
          <ShowroomPanel
            id="layout"
            eyebrow="12 · Layer 1 Layout Foundations"
            title="SectionHeader, Container Widths, ResponsiveGrid & Scoped Density Modes"
            description="Shared layout foundations governing public marketplace pages and future Broker, Owner, and Super Admin dashboards."
            badge="src/design-system/foundations/layout.tsx"
          >
            <MarketplaceSectionHeader
              eyebrow="Section Header Primitive"
              title="Explore Verified Localities"
              description="Left-aligned marketplace heading rhythm with optional real destination action."
              viewAllHref="/cities"
              viewAllLabel="All Cities"
              controls={
                <SegmentedControl
                  ariaLabel="Showroom page density mode"
                  size="compact"
                  value={density}
                  onValueChange={setDensity}
                  options={[
                    { value: "comfortable", label: "Comfortable" },
                    { value: "efficient", label: "Efficient" },
                    { value: "operational", label: "Operational" },
                  ]}
                />
              }
            />

            <Section surface="warm" spacing="compact" className="rounded-xl border border-border px-4">
              <ResponsiveGrid preset="3-col">
                <div className="rounded-lg border border-border bg-surface p-[var(--density-card-pad,16px)]">
                  <p className="font-display text-sm font-bold text-foreground">Standard Container</p>
                  <p className="mt-1 text-xs text-muted-foreground">1280px max width for Homepage, PDP, Cities, and Footer.</p>
                </div>
                <div className="rounded-lg border border-border bg-surface p-[var(--density-card-pad,16px)]">
                  <p className="font-display text-sm font-bold text-foreground">Wide Container</p>
                  <p className="mt-1 text-xs text-muted-foreground">1400px max width for Search Results, Filters, and Split Map.</p>
                </div>
                <div className="rounded-lg border border-border bg-surface p-[var(--density-card-pad,16px)]">
                  <p className="font-display text-sm font-bold text-foreground">Active Density Scope</p>
                  <p className="mt-1 text-xs font-semibold text-primary">p25-density-{density}</p>
                </div>
              </ResponsiveGrid>
            </Section>
          </ShowroomPanel>

          {/* 13. Phase 08 Production Property & Project Card Matrix */}
          <Phase08CardMatrix />
        </Container>
      </main>
      <Toaster />
    </PageShell>
  );
}
