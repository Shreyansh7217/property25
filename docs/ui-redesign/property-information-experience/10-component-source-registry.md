# 10 — Component Source Registry & Adoption Decisions

**Phase:** Super Master Prompt 18/50

---

## 1. Adopted Existing Primitives & Source References

Zero new third-party npm packages were installed in Phase 18. All components reuse Property25's verified React 19 + Radix UI + Lucide + Leaflet production primitives aligned to the locked 5-color palette (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`):

| Production Component | Reference Source URL | Underlying Primitive / License | Customization Applied for Property25 |
|---|---|---|---|
| `AllAmenitiesDialog` (`property-specifications-section.tsx`) | `https://ui.shadcn.com/docs/components/dialog` & `https://ui.shadcn.com/docs/components/sheet` | `@radix-ui/react-dialog` (`1.1.6`, MIT) | Dual responsive modal: centered `max-w-2xl` dialog on desktop (`sm+`), `85dvh` rounded bottom sheet on mobile; categorized real-amenity lists, Deep Slate backdrop blur, focus trap & Escape close. |
| `PropertyEMICalculator` sliders (`property-emi-calculator.tsx`) | `https://ui.shadcn.com/docs/components/slider` | `@radix-ui/react-slider` (MIT) via `src/components/ui/slider.tsx` | Burgundy Prime `#6B0F29` active range & thumb focus ring paired with keyboard-accessible exact numeric inputs and deterministic `calculateDetailedEmi()`. |
| `PropertySpecificationGroup` / `Row` | `https://ui.shadcn.com/docs/components/table` & `https://ui.shadcn.com/docs/components/separator` | Native semantic `<dl>/<dt>/<dd>` HTML + Tailwind 3.4 | Hairline Soft Gray `#D5D9DD` row dividers, Slate Blue `#2F4A64` labels, Deep Slate `#1E2936` `tabular-nums` values, zero horizontal scroll down to `320px`. |
| `NearbyFacilityCategoryFilter` | `https://ui.shadcn.com/docs/components/tabs` | Accessible WAI-ARIA `role="tablist"` / `role="tab"` native `<button>` controls | Burgundy Prime selected pills, horizontal non-wrapping overflow on narrow viewports, synchronized strictly with available POI categories. |
| `PropertyAmenityIcon` | `https://lucide.dev/icons` | `lucide-react` (`0.475.0`, ISC) | Uniform `20px` `strokeWidth={1.75}` Slate Blue line icons across 22 real estate amenity patterns with clean neutral fallback. |
| `PropertyDetailMap` | Existing `LeafletMapCanvas` (`src/components/maps/leaflet-map-canvas.tsx`) | `leaflet` + `supercluster` (BSD-2-Clause / ISC) | Added `PropertyMapLoadingState` skeleton, mobile scroll-protection overlay (`Tap to explore map`), and bidirectional `kind: "poi"` marker sync. |
| `PropertyMapLoadingState` & Nearby skeleton | `https://ui.shadcn.com/docs/components/skeleton` | `src/components/ui/skeleton.tsx` | Neutral restrained loading shimmer respecting `prefers-reduced-motion`. |
| `PropertyRegulatoryInformation` badges | `https://ui.shadcn.com/docs/components/badge` | `src/components/ui/badge.tsx` | Subtle neutral/Ivory status badges clearly differentiating `Advertiser Supplied` vs `Identifier Reviewed on Platform`. |

---

## 2. Rejected Decorative Candidates

- **Recharts / Chart.js for EMI Donut Chart:** Deliberately avoided adding extra charting JS on `/property/[slug]` for a 2-segment principal/interest split; replaced with a zero-dependency accessible proportional bar derived directly from `principalSharePct` & `interestSharePct` (`0 kB` charting overhead).
- **Aceternity / Magic UI Animated Spec Cards:** Rejected decorative hover-glow borders and entrance animations in favor of fast, scannable architectural typography and `150–250ms` restrained transitions.
