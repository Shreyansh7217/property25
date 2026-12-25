"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface FaqAccordionItem {
  id: string;
  question: string;
  answer: string;
  categoryName?: string;
}

export interface FAQAccordionProps {
  items: readonly FaqAccordionItem[];
  defaultOpenId?: string;
  className?: string;
}

/**
 * Reusable Accessible FAQAccordion Component (Phase 09)
 * - Keyboard accessible button triggers with aria-expanded & aria-controls.
 * - Deep Slate questions, Slate Blue category labels, and Burgundy active indicator.
 */
export function FAQAccordion({
  items,
  defaultOpenId,
  className,
}: FAQAccordionProps) {
  const [openId, setOpenId] = React.useState<string | null>(
    defaultOpenId ?? items[0]?.id ?? null
  );

  if (items.length === 0) return null;

  return (
    <div
      className={cn(
        "divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      {items.map((item) => {
        const isOpen = openId === item.id;
        const triggerId = `faq-trigger-${item.id}`;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div key={item.id} className="bg-surface">
            <h3>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-fast hover:bg-warm/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6 sm:py-5"
              >
                <span className="space-y-0.5">
                  {item.categoryName ? (
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      {item.categoryName}
                    </span>
                  ) : null}
                  <span className="block font-display text-sm font-bold text-foreground sm:text-base">
                    {item.question}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted/70 text-slate-blue-700 transition-all duration-fast",
                    isOpen && "rotate-180 border-primary/30 bg-primary-subtle text-primary"
                  )}
                  aria-hidden="true"
                >
                  <ChevronDown className="h-4 w-4" />
                </span>
              </button>
            </h3>

            {isOpen ? (
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="border-t border-border/70 bg-warm/45 px-5 py-4 text-sm leading-relaxed text-ink-slate sm:px-6 sm:py-5"
              >
                <p className="max-w-3xl whitespace-pre-line">{item.answer}</p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export interface HomepageFaqSectionProps {
  items: readonly FaqAccordionItem[];
  eyebrow?: string;
  title?: string;
  description?: string;
}

/**
 * Homepage Frequently Asked Questions — Editorial Split Layout (Phase 09)
 */
export function HomepageFaqSection({
  items,
  eyebrow = "Help & Clarity",
  title = "Frequently Asked Questions",
  description = "Clear answers about discovering properties, comparing specifications, and submitting listing requests on Property25.",
}: HomepageFaqSectionProps) {
  if (items.length === 0) return null;

  return (
    <section id="homepage-faq" className="lsf-section-warm">
      <Container width="standard">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-4">
            <SectionHeading
              eyebrow={eyebrow}
              title={title}
              description={description}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="outline" size="sm">
                <Link href="/faq">
                  <span>View All FAQs</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="text-slate-blue-700 hover:text-primary">
                <Link href="/help">Help Center</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-8">
            <FAQAccordion items={items} />
          </div>
        </div>
      </Container>
    </section>
  );
}
