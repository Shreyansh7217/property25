import * as React from "react";
import {
  BedDouble,
  Briefcase,
  Building,
  Building2,
  Castle,
  Compass,
  Factory,
  Home,
  LandPlot,
  Laptop,
  Layers,
  MapPin,
  Store,
  Trees,
  Users,
  Warehouse,
} from "lucide-react";

const ICON_COMPONENTS: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  Home,
  Castle,
  Trees,
  LandPlot,
  Briefcase,
  Store,
  Users,
  Factory,
  Warehouse,
  Laptop,
  BedDouble,
  Building,
  Layers,
  MapPin,
  Compass,
};

export function TaxonomyIcon({
  name,
  className = "h-5 w-5",
}: {
  name?: string | null;
  className?: string;
}) {
  const IconComponent = (name && ICON_COMPONENTS[name]) || Building2;
  return <IconComponent className={className} aria-hidden="true" />;
}
