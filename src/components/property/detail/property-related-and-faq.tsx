"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, ShieldAlert } from "lucide-react";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { PropertyCard } from "@/components/property/property-card";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <section id="related" aria-labelledby="related-heading" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2
            id="related-heading"
            className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            {config.headings.relatedHeading}
          </h2>
          {config.headings.relatedSubheading ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {config.headings.relatedSubheading}
            </p>
          ) : null}
        </div>
        <Button asChild size="sm" variant="outline" className="w-fit gap-1.5 bg-surface">
          <Link
            href={`/properties?city=${encodeURIComponent(
              citySlugOrName.toLowerCase().replace(/\s+/g, "-")
            )}`}
          >
            <span>Browse All in {citySlugOrName}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, config.relatedConfig.maxCards).map((item) => (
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
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="flex flex-col items-start justify-between gap-3 p-6 sm:flex-row sm:items-center">
            <p className="text-sm text-muted-foreground">
              {config.relatedConfig.emptyRelatedMessage}
            </p>
            <Button asChild size="sm" variant="outline" className="shrink-0">
              <Link href="/properties">Explore Property Search</Link>
            </Button>
          </CardContent>
        </Card>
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
    <div className="space-y-6">
      {showFaqs ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
              <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <FAQAccordion items={accordionItems} className="shadow-none" />
          </CardContent>
        </Card>
      ) : null}

      {showCompliance ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground shadow-subtle"
        >
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p>{config.complianceDisclaimer}</p>
        </div>
      ) : null}
    </div>
  );
}
