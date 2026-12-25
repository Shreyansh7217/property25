/**
 * Property25 — Standardized Iconography Contract (Lucide React Exclusively)
 * Enforces single icon system, consistent stroke weights (1.75–2px), and explicit sizing.
 */

import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Heart,
  Home,
  Landmark,
  Layers,
  Map,
  MapPin,
  Maximize2,
  Phone,
  Search,
  Share2,
  SlidersHorizontal,
  Sofa,
  type LucideIcon,
} from "lucide-react";

export const ICON_SIZES = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  feature: 40,
} as const;

export const ICON_STROKE_WIDTH = {
  fine: 1.75,
  default: 2,
} as const;

export const MARKETPLACE_ICONS: Record<string, LucideIcon> = {
  location: MapPin,
  bedrooms: BedDouble,
  bathrooms: Bath,
  area: Maximize2,
  parking: Car,
  furnishing: Sofa,
  floor: Layers,
  building: Building2,
  residential: Home,
  land: Landmark,
  commercial: Building2,
  wishlist: Heart,
  share: Share2,
  contact: Phone,
  search: Search,
  filters: SlidersHorizontal,
  map: Map,
} as const;
