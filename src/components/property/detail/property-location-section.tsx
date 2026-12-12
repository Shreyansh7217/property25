import Link from "next/link";
import { Building2, Compass, ExternalLink, MapPin, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PropertyDetailMap } from "@/components/maps/property-detail-map";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyLocationSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyLocationSection({
  property,
  config,
}: PropertyLocationSectionProps) {
  const { location, project } = property;
  const citySlug = location.citySlug ?? location.city.toLowerCase().replace(/\s+/g, "-");
  const localityGuideHref = location.localitySlug
    ? `/cities/${encodeURIComponent(citySlug)}/${encodeURIComponent(location.localitySlug)}`
    : null;
  const searchCityHref = `/properties?city=${encodeURIComponent(citySlug)}`;
  const searchLocalityHref = `/properties?city=${encodeURIComponent(
    citySlug
  )}&q=${encodeURIComponent(location.locality)}`;
  const safeLocationNotice = /Prompt\s*\d+/i.test(config.labels.locationMapNotice)
    ? "Locality hierarchy and geographic coordinates reflect recorded listing details. Exact unit or tower address is shared directly by the advertiser upon enquiry."
    : config.labels.locationMapNotice;

  return (
    <Card id="location" className="scroll-mt-24 border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
            <MapPin className="h-5 w-5 text-accent" aria-hidden="true" />
            <span>{config.headings.locationHeading}</span>
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {localityGuideHref ? (
              <Button asChild size="sm" variant="outline" className="border-accent/30 bg-surface text-xs text-accent hover:bg-accent-subtle">
                <Link href={localityGuideHref}>
                  Explore {location.locality} Guide
                </Link>
              </Button>
            ) : null}
            {location.locality ? (
              <Button asChild size="sm" variant="ghost" className="text-xs text-accent">
                <Link href={searchLocalityHref}>More in {location.locality}</Link>
              </Button>
            ) : null}
            <Button asChild size="sm" variant="outline" className="text-xs">
              <Link href={searchCityHref}>Explore {location.city} Properties</Link>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {location.exactAddress && <p className="rounded-xl border p-4 text-sm"><span className="font-semibold">Property address: </span>{location.exactAddress}</p>}
        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border/80 bg-section/70 p-4 text-xs sm:grid-cols-4">
          {location.subLocality ? (
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Micro-locality / Sector
              </dt>
              <dd className="mt-1 font-semibold text-primary">{location.subLocality}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Locality
            </dt>
            <dd className="mt-1 font-semibold text-primary">{location.locality}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              City
            </dt>
            <dd className="mt-1 font-semibold text-primary">{location.city}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              State / PIN
            </dt>
            <dd className="mt-1 font-semibold text-primary">
              {location.state}
              {location.pincode ? ` · ${location.pincode}` : ""}
            </dd>
          </div>
        </dl>

        {project ? (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-section/50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-surface text-accent shadow-subtle">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-primary">{project.name}</p>
                  {project.isVerified ? (
                    <Badge variant="success" className="text-[10px]">
                      Verified Project
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {project.totalTowers ? `${project.totalTowers} Towers · ` : ""}
                  {project.totalUnits ? `${project.totalUnits} Units · ` : ""}
                  {project.reraRegistrationNo
                    ? `Project RERA: ${project.reraRegistrationNo}`
                    : "Masterplan Development"}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Privacy-Safe Geographic Context & Interactive Neighborhood Street Map */}
        <div className="space-y-4 rounded-xl border border-border/80 bg-section/60 p-4 sm:p-5">
          {location.hasCoordinates &&
            typeof location.latitude === "number" &&
            typeof location.longitude === "number" ? (
            <PropertyDetailMap
              propertyId={property.id}
              title={property.title}
              locality={location.locality}
              city={location.city}
              latitude={location.latitude}
              longitude={location.longitude}
              priceLabel={
                property.price > 0
                  ? formatIndianPrice(property.price).compactFormatted
                  : "Price on Request"
              }
              exactLocation={!property.requiresPhoneVerification}
            />
          ) : null}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-primary">
                <Compass className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>
                  {location.hasCoordinates
                    ? "Verified Geocoordinates Recorded"
                    : "Locality-Level Geographic Context"}
                </span>
                <Badge variant="outline" className="bg-surface text-[10px] font-medium">
                  <Shield className="mr-1 h-3 w-3 text-accent" aria-hidden="true" />
                  Privacy Protected
                </Badge>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {property.requiresPhoneVerification ? safeLocationNotice : "Property location details are available to signed-in users with completed mobile details. Confirm listing details with the advertiser before visiting."}
              </p>
              {location.hasCoordinates &&
                typeof location.latitude === "number" &&
                typeof location.longitude === "number" ? (
                <p className="font-mono text-xs font-medium text-primary">
                  WGS84: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                </p>
              ) : null}
            </div>

            {location.hasCoordinates &&
              typeof location.latitude === "number" &&
              typeof location.longitude === "number" ? (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="shrink-0 gap-1.5 bg-surface"
              >
                <a
                  href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                    String(location.latitude)
                  )}&mlon=${encodeURIComponent(String(location.longitude))}#map=15/${encodeURIComponent(
                    String(location.latitude)
                  )}/${encodeURIComponent(String(location.longitude))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Open Map Location</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
