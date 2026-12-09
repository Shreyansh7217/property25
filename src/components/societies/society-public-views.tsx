import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  MapPin,
  Shield,
  ShieldCheck,
} from "lucide-react";
import type {
  PublicSocietyDetailDto,
  PublicSocietySummaryDto,
} from "@/modules/societies/service";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyDetailMap } from "@/components/maps/property-detail-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function SocietyDirectoryView({
  items,
  totalCount,
}: {
  items: readonly PublicSocietySummaryDto[];
  totalCount: number;
}) {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
          property25 Communities
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
          Verified Housing Societies &amp; Residential Communities
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Browse structured residential communities backed by canonical Indian locations, approved
          amenities, and genuine live published property inventory. Showing {totalCount}{" "}
          {totalCount === 1 ? "community" : "communities"}.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Building2 className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-bold text-primary">
            No Published Societies Available Yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Community profiles appear here only after source verification and editorial approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((soc) => (
            <Link
              key={soc.id}
              href={`/societies/${encodeURIComponent(soc.slug)}`}
              className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition hover:border-accent/50 hover:shadow-card"
            >
              <div className="relative h-44 w-full bg-section">
                {soc.coverImageUrl ? (
                  <Image
                    src={soc.coverImageUrl}
                    alt={soc.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground/40">
                    <Building2 className="h-10 w-10" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {soc.communityType.replaceAll("_", " ")}
                  </Badge>
                  {soc.isVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-base font-bold text-primary group-hover:text-accent">
                  {soc.name}
                </h2>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {soc.localityName}, {soc.cityName}
                  </span>
                </p>
                <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                  <span className="font-semibold text-primary">
                    {soc.inventory.totalActive} active{" "}
                    {soc.inventory.totalActive === 1 ? "listing" : "listings"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent">
                    <span>View Community</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SocietyDetailView({
  society,
  isPrivatePreview = false,
}: {
  society: PublicSocietyDetailDto;
  isPrivatePreview?: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {isPrivatePreview ? (
        <div
          data-testid="admin-society-private-preview-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
        >
          <span className="font-semibold">
            Super Admin Society Preview Mode · Private preview blocked from public indexing.
          </span>
          <Button asChild size="sm" variant="outline" className="h-7 bg-white text-xs">
            <Link href={`/admin/societies/${society.id}/edit`}>Back to Editor</Link>
          </Button>
        </div>
      ) : null}

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
          </li>
          <li>/</li>
          <li>
            <Link href="/societies" className="hover:text-primary">
              Societies
            </Link>
          </li>
          <li>/</li>
          <li className="font-semibold text-primary">{society.name}</li>
        </ol>
      </nav>

      {/* Hero & Overview */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {society.communityType.replaceAll("_", " ")}
              </Badge>
              {society.isVerified ? (
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>Verified Community</span>
                </Badge>
              ) : null}
              <Badge variant="outline" className="gap-1 text-[10px]">
                <Shield className="h-3 w-3 text-accent" aria-hidden="true" />
                <span>Resident Privacy Protected</span>
              </Badge>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              {society.name}
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>
                {[society.localityName, society.cityName, society.stateName, society.pincode]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-border bg-section/60 px-4 py-3 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live Published Inventory
            </p>
            <p className="font-display text-xl font-bold text-primary">
              {society.inventory.totalActive} Active{" "}
              {society.inventory.totalActive === 1 ? "Listing" : "Listings"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {society.inventory.forSaleCount} Sale · {society.inventory.forRentCount} Rent
            </p>
          </div>
        </div>

        {society.description ? (
          <p className="mt-4 max-w-4xl text-sm leading-relaxed text-slate-700">
            {society.description}
          </p>
        ) : null}

        {/* Related Project / Originating Developer */}
        {society.projectSummary || society.developerSummary ? (
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border/70 pt-4 sm:grid-cols-2">
            {society.projectSummary ? (
              <div className="rounded-xl border border-border bg-section/40 p-3.5 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Associated Development Project
                </p>
                <Link
                  href={`/projects/${encodeURIComponent(society.projectSummary.slug)}`}
                  className="mt-1 inline-flex items-center gap-1 font-display text-sm font-bold text-accent hover:underline"
                >
                  <span>{society.projectSummary.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
            {society.developerSummary ? (
              <div className="rounded-xl border border-border bg-section/40 p-3.5 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Originating Developer
                </p>
                <Link
                  href={`/developers/${encodeURIComponent(society.developerSummary.slug)}`}
                  className="mt-1 inline-flex items-center gap-1 font-display text-sm font-bold text-accent hover:underline"
                >
                  <span>{society.developerSummary.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {society.developerRelationshipNote ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {society.developerRelationshipNote}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Approved Amenities */}
      {society.amenities.length > 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
          <h2 className="font-display text-lg font-bold text-primary">
            Verified Community Amenities
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {society.amenities.map((am) => (
              <div
                key={am.code}
                className="flex items-start gap-2 rounded-xl border border-border bg-section/50 p-3 text-xs"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-primary">{am.label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {am.status === "PROPOSED" ? "Proposed facility" : "Operational"} ·{" "}
                    {am.sourceAttribution}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Location Map (Privacy-Protected Public Coordinates) */}
      {society.latitude != null && society.longitude != null ? (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
          <h2 className="mb-3 font-display text-lg font-bold text-primary">
            Location &amp; Geographic Context
          </h2>
          <PropertyDetailMap
            propertyId={society.id}
            title={society.name}
            locality={society.localityName}
            city={society.cityName}
            latitude={society.latitude}
            longitude={society.longitude}
            priceLabel={society.name}
          />
        </section>
      ) : null}

      {/* Genuine Active Published Properties */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-primary">
          Published Properties in {society.name} ({society.properties.length})
        </h2>
        {society.properties.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {society.properties.map((p) => (
              <PropertyCard key={p.id} property={p} variant="grid" />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-6 text-xs text-muted-foreground">
            No active listings are currently published inside {society.name}. Community existence is
            recorded independently of live listing availability.
          </div>
        )}
      </section>
    </div>
  );
}
