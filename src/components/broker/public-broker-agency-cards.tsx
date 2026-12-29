import Link from "next/link";
import Image from "next/image";
import { Building2, Calendar, Globe, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PublicAgencyProfileDto } from "@/modules/agency/service";
import type { getPublicBrokerProfile } from "@/modules/broker/service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

type PublicBrokerProfileDto = NonNullable<
  Awaited<ReturnType<typeof getPublicBrokerProfile>>
>;

function ListingShowcaseGrid({
  heading,
  listings,
}: {
  heading: string;
  listings: PublicBrokerProfileDto["listings"];
}) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-bold text-foreground">{heading}</h2>
      {listings.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No active public properties listed right now.
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <Link
              key={item.id}
              href={`/property/${item.slug}`}
              className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition hover:border-accent/50"
            >
              <div className="relative h-48 w-full bg-surface-muted">
                {item.coverImageUrl ? (
                  <Image
                    src={item.coverImageUrl}
                    alt={item.title}
                    fill
                    unoptimized={needsOriginalPhoto(item.coverImageUrl)}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Building2 className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="space-y-1.5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                  {item.propertyTypeName}
                </p>
                <h3 className="line-clamp-1 font-display text-base font-bold text-foreground group-hover:text-accent">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {item.locality}, {item.city}
                </p>
                <p className="pt-1 font-display text-lg font-bold text-foreground">
                  {formatIndianPrice(item.price).compactFormatted}
                  {item.priceFrequency === "MONTHLY" ? " / mo" : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function PublicBrokerProfileCard({
  profile,
}: {
  profile: PublicBrokerProfileDto;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Card className="overflow-hidden border-border bg-surface shadow-card">
        <div className="border-b border-border bg-primary p-6 text-primary-foreground sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-white/20 bg-white/10 text-white">
              Real Estate Broker
            </Badge>
            {profile.isVerifiedBroker ? (
              <Badge className="gap-1 border border-emerald-400/30 bg-emerald-500/15 text-emerald-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Partner
              </Badge>
            ) : null}
            {profile.reraRegistrationNo ? (
              <Badge className="border border-white/20 bg-white/10 font-mono text-[11px] text-white">
                RERA: {profile.reraRegistrationNo}
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            {profile.displayName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-200">
            {profile.agencyName ? <span>{profile.agencyName}</span> : null}
            {profile.city ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-blue-300" />
                {profile.city}
              </span>
            ) : null}
            <span>{profile.activeListingsCount} active listings</span>
          </div>
        </div>
        {(profile.bio || profile.operatingAreas.length > 0) ? (
          <CardContent className="space-y-3 p-6 text-sm leading-6 text-muted-foreground">
            {profile.bio ? <p>{profile.bio}</p> : null}
            {profile.operatingAreas.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-foreground">Operating corridors:</span>
                {profile.operatingAreas.map((area) => (
                  <Badge key={area} variant="outline" className="text-xs">
                    {area}
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardContent>
        ) : null}
      </Card>

      <ListingShowcaseGrid
        heading={`Active Listings Managed by ${profile.displayName}`}
        listings={profile.listings}
      />
    </div>
  );
}

export function PublicAgencyProfileCard({
  agency,
}: {
  agency: PublicAgencyProfileDto;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Card className="overflow-hidden border-border bg-surface shadow-card">
        <div className="border-b border-border bg-primary p-6 text-primary-foreground sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-white/20 bg-white/10 text-white">
              Real Estate Agency
            </Badge>
            {agency.isVerifiedAgency ? (
              <Badge className="gap-1 border border-emerald-400/30 bg-emerald-500/15 text-emerald-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Agency
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            {agency.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-200">
            {agency.headquartersCity ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-blue-300" />
                {agency.headquartersCity}
              </span>
            ) : null}
            {agency.establishedYear ? (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-blue-300" />
                Est. {agency.establishedYear}
              </span>
            ) : null}
            {agency.websiteUrl ? (
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3.5 w-3.5 text-blue-300" />
                {agency.websiteUrl}
              </span>
            ) : null}
            <span>{agency.activeListingsCount} active listings</span>
          </div>
        </div>
        {agency.description ? (
          <CardContent className="p-6 text-sm leading-6 text-muted-foreground">
            {agency.description}
          </CardContent>
        ) : null}
      </Card>

      <ListingShowcaseGrid
        heading={`Published Inventory by ${agency.name}`}
        listings={agency.listings}
      />
    </div>
  );
}
