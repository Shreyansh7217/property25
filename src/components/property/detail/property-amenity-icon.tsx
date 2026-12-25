import * as React from "react";
import {
  ArrowUpDown,
  Briefcase,
  Building2,
  Car,
  Cctv,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Fuel,
  Home,
  PhoneCall,
  ShieldCheck,
  Smile,
  Sun,
  Trees,
  Trophy,
  Utensils,
  Waves,
  Wifi,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { PropertyAmenityItem } from "@/types/property-detail";
import { cn } from "@/lib/utils/cn";

/**
 * Consistent production line-icon mapping for Property25 amenities.
 * Uses strictly Lucide 20px stroke icons (zero emojis, zero decorative multi-color badges)
 * with a clean neutral fallback (`CheckCircle2`) for unrecognized amenity codes.
 */
const ICON_MATCHERS: ReadonlyArray<{
  pattern: RegExp;
  icon: LucideIcon;
}> = [
  { pattern: /pool|swim|aquatic|spa/i, icon: Waves },
  { pattern: /gym|fitness|workout|dumbbell|yoga|health/i, icon: Dumbbell },
  { pattern: /club|lounge|banquet|community|hall|building/i, icon: Building2 },
  { pattern: /lift|elevator|escalator/i, icon: ArrowUpDown },
  { pattern: /power|backup|dg|generator|electric|zap/i, icon: Zap },
  { pattern: /cctv|camera|surveillance/i, icon: Cctv },
  { pattern: /security|guard|gated|perimeter|access|shield/i, icon: ShieldCheck },
  { pattern: /fire|sprinkler|alarm|flame/i, icon: Flame },
  { pattern: /garden|lawn|green|landscape|tree|forest|terrace.*garden|\bpark\b/i, icon: Trees },
  { pattern: /parking|car|ev|charging|garage|valet/i, icon: Car },
  { pattern: /play|kid|child|creche/i, icon: Smile },
  { pattern: /jog|walk|cycle|track|trail/i, icon: Footprints },
  { pattern: /sport|tennis|badminton|squash|basketball|cricket|golf|court/i, icon: Trophy },
  { pattern: /water|sump|borewell|rainwater|harvest|stp|droplet/i, icon: Droplets },
  { pattern: /wifi|internet|broadband|fiber|fibre/i, icon: Wifi },
  { pattern: /solar|sustainab|eco|sun|terrace/i, icon: Sun },
  { pattern: /ac|air.*cond|hvac|ventilat|wind|central.*cool/i, icon: Wind },
  { pattern: /intercom|phone|concierge/i, icon: PhoneCall },
  { pattern: /gas|piped|png/i, icon: Fuel },
  { pattern: /cafe|dining|pantry|food|meal|kitchen|restaurant/i, icon: Utensils },
  { pattern: /conference|meeting|boardroom|business|workstation|co.?work/i, icon: Briefcase },
  { pattern: /terrace|balcony|home|house/i, icon: Home },
];

export function resolveAmenityIcon(
  amenity: Pick<PropertyAmenityItem, "code" | "name" | "iconName">
): LucideIcon {
  const haystack = [amenity.iconName, amenity.code, amenity.name]
    .filter(Boolean)
    .join(" ");

  for (const matcher of ICON_MATCHERS) {
    if (matcher.pattern.test(haystack)) {
      return matcher.icon;
    }
  }

  return CheckCircle2;
}

export function PropertyAmenityIcon({
  amenity,
  className,
}: {
  amenity: Pick<PropertyAmenityItem, "code" | "name" | "iconName">;
  className?: string;
}) {
  const Icon = resolveAmenityIcon(amenity);
  return (
    <Icon
      className={cn("h-5 w-5 shrink-0 text-slate-blue-700", className)}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}

export interface AmenityCategoryGroup {
  category: string;
  items: PropertyAmenityItem[];
}

/**
 * Groups amenities strictly by their real database `category` without fabricating
 * artificial categories or altering source names.
 */
export function groupAmenitiesByCategory(
  amenities: readonly PropertyAmenityItem[]
): AmenityCategoryGroup[] {
  const map = new Map<string, PropertyAmenityItem[]>();

  for (const item of amenities) {
    const label = item.category?.trim() || "General Facilities";
    const list = map.get(label) ?? [];
    list.push(item);
    map.set(label, list);
  }

  return Array.from(map.entries()).map(([category, items]) => ({
    category,
    items,
  }));
}
