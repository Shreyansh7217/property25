# 03 — Component API Reference & Composition Patterns

All reusable components follow uniform TypeScript prop conventions (`variant`, `size`, `disabled`, `loading`, `value`, `defaultValue`, `onValueChange`, `error`, `required`, `className`, `ariaLabel`) with zero `any` types and strict compatibility with `noUncheckedIndexedAccess: true`.

---

## 1. Actions & Controls

```tsx
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { SegmentedControl } from "@/components/ui/segmented-control";

<Button variant="primary" size="search" loading={submitting} loadingText="Searching...">
  Search Properties
</Button>

<IconButton label="Save property" tooltip="Save" shape="circle" active={saved} onClick={toggle}>
  <Heart />
</IconButton>

<SegmentedControl
  ariaLabel="View mode"
  value={view}
  onValueChange={setView}
  options={[
    { value: "list", label: "List", icon: <List /> },
    { value: "grid", label: "Grid", icon: <LayoutGrid /> },
    { value: "map", label: "Map", icon: <MapIcon /> },
  ]}
/>
```

## 2. Forms, Specialized Inputs & OTP

```tsx
import { FormField } from "@/components/ui/field";
import { PhoneInput, CurrencyInput, AreaInput, TextareaWithCounter } from "@/components/ui/specialized-inputs";
import { OtpInputGroup } from "@/components/ui/otp-input-group";

<FormField id="phone" label="Mobile Number" required error={errors.phone}>
  <PhoneInput id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
</FormField>

<OtpInputGroup length={6} value={code} onValueChange={setCode} onComplete={verifyCode} />
```

## 3. Search & Filters

```tsx
import { MarketplaceLocationAutocomplete } from "@/components/search/marketplace-location-autocomplete";
import { BudgetRange, ConfigurationSelector, FilterChipBar, FilterGroup, AdvancedFilterPanelFoundation } from "@/components/filters";

<MarketplaceLocationAutocomplete
  fetchSuggestions={fetchLocationsApi}
  selectionMode="multiple"
  maxSelections={3}
  selectedLocations={locations}
  onSelectedLocationsChange={setLocations}
/>

<AdvancedFilterPanelFoundation presentation="sheet" activeCount={count} onApply={apply} onReset={reset}>
  <FilterGroup title="Budget" selectedCount={hasBudget ? 1 : 0} onClear={clearBudget}>
    <BudgetRange mode="SALE" showClearButton={false} value={budget} onValueChange={setBudget} />
  </FilterGroup>
  <FilterGroup title="Configuration" selectedCount={bhks.length} onClear={clearBhks}>
    <ConfigurationSelector category={category} value={bhks} onValueChange={setBhks} />
  </FilterGroup>
</AdvancedFilterPanelFoundation>
```

## 4. Composable Marketplace Cards, Media & Actions

```tsx
import {
  PropertyCardRoot, PropertyCardMedia, PropertyCardBadgeSlot, PropertyCardWishlistSlot,
  PropertyCardBody, PropertyCardMeta, PropertyCardTitle, PropertyCardLocation, PropertyCardFooter,
  PropertyImage, PropertyPrice, PropertySpecificationList, WishlistButton, ShareButton, ContactIdentity,
} from "@/components/marketplace";

<PropertyCardRoot layout="grid">
  <PropertyCardMedia>
    <PropertyImage src={listing.coverUrl} alt={listing.title} hoverZoom />
    <PropertyCardBadgeSlot><Badge variant="success">Ready to Move</Badge></PropertyCardBadgeSlot>
    <PropertyCardWishlistSlot><WishlistButton saved={isSaved} onToggle={toggleSave} /></PropertyCardWishlistSlot>
  </PropertyCardMedia>
  <PropertyCardBody>
    <PropertyCardMeta><span>Residential · Sale</span></PropertyCardMeta>
    <PropertyPrice amountInr={listing.priceInr} pricePerSqft={listing.ratePerSqft} />
    <PropertyCardTitle>{listing.title}</PropertyCardTitle>
    <PropertyCardLocation>{listing.locality}</PropertyCardLocation>
    <PropertySpecificationList category={listing.category} items={specs} />
    <PropertyCardFooter>
      <ContactIdentity name={listing.ownerName} roleLabel="Property Owner" size="sm" isVerified={listing.isVerified} />
      <ShareButton title={listing.title} url={listing.url} variant="icon" size="compact" />
    </PropertyCardFooter>
  </PropertyCardBody>
</PropertyCardRoot>
```
