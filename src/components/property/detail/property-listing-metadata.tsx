import * as React from "react";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export interface PropertyListingMetadataProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

/**
 * Visually secondary listing provenance metadata strip.
 * Exposes ONLY public listing metadata (public reference code, listing source,
 * published/updated dates, and review status) — never internal DB IDs, admin notes,
 * or fabricated viewing counts.
 */
export function PropertyListingMetadata({
  property,
  config,
}: PropertyListingMetadataProps) {
  const publishedText = formatShortDate(property.publishedAt);
  const updatedText = formatShortDate(property.updatedAt);

  const items: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (property.referenceCode) {
    items.push({ label: "Reference ID", value: property.referenceCode, mono: true });
  }
  items.push({
    label: "Listing Source",
    value: property.advertiser.roleLabel || "Property Advertiser",
  });
  if (property.reraRegistrationNo) {
    items.push({ label: "RERA number", value: property.reraRegistrationNo, mono: true });
  }
  if (publishedText) {
    items.push({ label: "Published", value: publishedText });
  }
  if (updatedText) {
    items.push({ label: "Last Updated", value: updatedText });
  }
  items.push({
    label: "Review Status",
    value: property.isVerified
      ? config.labels.verifiedBadgeText
      : "Advertiser Submitted",
  });

  return (
    <section
      aria-labelledby="listing-metadata-heading"
      data-testid="property-listing-metadata"
      className="border-t border-border pt-6"
    >
      <h2
        id="listing-metadata-heading"
        className="text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700"
      >
        Additional Listing Information
      </h2>

      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-xs font-medium text-muted-foreground">
              {item.label}
            </dt>
            <dd
              className={
                item.mono
                  ? "mt-0.5 break-all font-mono text-xs font-semibold text-foreground"
                  : "mt-0.5 text-xs font-semibold text-foreground"
              }
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {property.reraRegistrationNo ? (
        <p className="mt-3 max-w-[65ch] text-xs leading-relaxed text-muted-foreground">
          The advertiser supplied this RERA number. Check it on your state RERA authority&apos;s
          website before you pay anything. property25 does not certify registrations.
        </p>
      ) : null}
    </section>
  );
}
