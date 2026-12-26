"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, ShieldAlert } from "lucide-react";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { PropertyCard } from "@/components/property/property-card";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import { Button } from "@/components/ui/button";
import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import { cn } from "@/lib/utils/cn";
import type { PropertySummary } from "@/types";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyRelatedSectionProps {
  items: readonly PropertySummary[];
  config: PropertyDetailConfigPayload;
  isDemoPreview: boolean;
  citySlugOrName: string;
}

export function PropertyRelatedSection({
  items,
  config,
  isDemoPreview,
  citySlugOrName,
}: PropertyRelatedSectionProps) {
  const [contactProperty, setContactProperty] =
    React.useState<PropertySummary | null>(null);

  const visibleItems = items.slice(0, config.relatedConfig.maxCards);
  const cityNames = new Set(
    [citySlugOrName, ...getVerifiedCityAliasVariants(citySlugOrName)].map((name) => name.trim().toLowerCase())
  );
  // Other cities are only offered when this one has nothing comparable, and are labelled as such.
  const isElsewhere =
    visibleItems.length > 0 &&
    visibleItems.every((item) => !cityNames.has(item.location.city.trim().toLowerCase()));
  const heading = isElsewhere
    ? "Similar properties in other cities"
    : config.headings.relatedHeading;
  const subheading = isElsewhere
    ? `There is nothing comparable in ${citySlugOrName} right now, so these are elsewhere in India.`
    : visibleItems.length > 0
      ? `Closest matches in ${citySlugOrName} by locality, type, size and price.`
      : null;
  // Prevent single orphan card on row 2 when exactly 4 similar properties are returned
  const gridColsClass =
    visibleItems.length >= 4
      ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
      : visibleItems.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      id="related"
      aria-labelledby="related-heading"
      className="scroll-mt-32 space-y-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2
            id="related-heading"
            className="mt-1 font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-2xl"
          >
            {heading}
          </h2>
          {subheading ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {subheading}
            </p>
          ) : null}
        </div>
        <Button
          asChild
          size="sm"
          variant="outline"
          className="w-fit gap-1.5 border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/60"
        >
          <Link
            href={`/properties?city=${encodeURIComponent(
              citySlugOrName.toLowerCase().replace(/\s+/g, "-")
            )}`}
          >
            <span>Browse All in {citySlugOrName}</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {visibleItems.length > 0 ? (
        <div className={cn("grid gap-5", gridColsClass)}>
          {visibleItems.map((item) => (
            <PropertyCard
              key={item.id}
              property={item}
              variant="grid"
              isDemoPreview={isDemoPreview}
              onContactAdvertiser={
                !isDemoPreview && item.status === "ACTIVE"
                  ? (target) => setContactProperty(target)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">
            {config.relatedConfig.emptyRelatedMessage}
          </p>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="shrink-0 border-border bg-surface text-foreground hover:bg-warm/60"
          >
            <Link href="/properties">Explore Property Search</Link>
          </Button>
        </div>
      )}

      <CardContactAdvertiserModal
        property={contactProperty}
        open={Boolean(contactProperty)}
        onClose={() => setContactProperty(null)}
      />
    </section>
  );
}

export interface PropertyFaqsAndComplianceProps {
  config: PropertyDetailConfigPayload;
  faqs: ReadonlyArray<{ question: string; answer: string }>;
}

export function PropertyFaqsAndCompliance({
  config,
  faqs,
}: PropertyFaqsAndComplianceProps) {
  const showFaqs = config.visibility.showFaqs && faqs.length > 0;
  const showCompliance =
    config.visibility.showComplianceDisclaimer &&
    Boolean(config.complianceDisclaimer.trim());

  if (!showFaqs && !showCompliance) return null;

  const accordionItems = faqs.map((faq, idx) => ({
    id: `property-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }));

  return (
    <div className="space-y-6 border-t border-border pt-7">
      {showFaqs ? (
        <section aria-labelledby="property-faq-heading" className="space-y-4">
          <h2
            id="property-faq-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
          >
            <HelpCircle className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
            <span>Frequently Asked Questions</span>
          </h2>
          <FAQAccordion items={accordionItems} className="shadow-none" />
        </section>
      ) : null}

      {showCompliance ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-border/80 bg-warm/35 p-4 text-xs leading-relaxed text-muted-foreground"
        >
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
          <p>{config.complianceDisclaimer}</p>
        </div>
      ) : null}
    </div>
  );
}
