"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin, MessageSquare } from "lucide-react";
import { PriceDisplay } from "@/components/property/price-display";
import { SaveAction } from "@/components/property/property-card-actions";
import { usePropertyMediaAccess } from "@/components/property/property-media-access";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { Button } from "@/components/ui/button";
import {
  resolveCardClassificationLabel,
  resolveCardSpecifications,
} from "@/lib/property/card-specs";
import {
  illustrationAlt,
  illustrationUrl,
  protectedPhotoUrl,
  resolveCardMedia,
  resolveIllustrationKind,
} from "@/lib/property/listing-media";
import type { PropertySummary } from "@/types";

/** Small horizontal card for map panels. Shares its labels, photo rules and save state with PropertyCard. */
export function MapListingCard({
  property,
  onContactAdvertiser,
}: {
  property: PropertySummary;
  onContactAdvertiser?: (property: PropertySummary) => void;
}) {
  const access = usePropertyMediaAccess();
  const readOnly = usePublicReadOnly();
  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const kind = resolveIllustrationKind(property);
  const photo = resolveCardMedia(property.media, access).photos[0];
  const specs = resolveCardSpecifications(property)
    .slice(0, 3)
    .map((spec) => spec.value)
    .join(" · ");

  return (
    <article className="flex gap-3 rounded-xl border border-border bg-surface p-3 shadow-subtle">
      <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-section">
        <Image
          src={photo ? (photo.isIllustration ? protectedPhotoUrl(photo.id, 480) : photo.url) : illustrationUrl(kind)}
          alt={photo ? photo.altText || property.title : illustrationAlt(kind)}
          fill
          sizes="96px"
          unoptimized={Boolean(photo?.isIllustration)}
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted-foreground">
              {purposeLabel} · {typeLabel}
            </p>
            <PriceDisplay amountInr={property.price} transactionType={property.transactionType} size="sm" />
          </div>
          <SaveAction property={property} />
        </div>
        <h3 className="truncate text-sm font-semibold text-foreground">{property.title}</h3>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {property.location.locality}, {property.location.city}
          </span>
        </p>
        {specs ? <p className="truncate text-xs text-foreground">{specs}</p> : null}
        <div className="mt-auto flex items-center gap-2 pt-2">
          <Link
            href={`/property/${property.slug}`}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            View Details
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          {onContactAdvertiser && !readOnly && property.status === "ACTIVE" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs"
              onClick={() => onContactAdvertiser(property)}
            >
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              Enquire
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
