"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/layout/primitives";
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

/** One answer open at a time; each question is a button inside a heading. */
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
        "divide-y divide-border border-y border-border",
        className
      )}
    >
      {items.map((item) => {
        const isOpen = openId === item.id;
        const triggerId = `faq-trigger-${item.id}`;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="group flex w-full items-center justify-between gap-4 py-4 text-left focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="font-display text-base font-bold leading-snug text-foreground group-hover:text-primary">
                  {item.question}
                </span>
                <ChevronDown
                  className={cn(
                    "size-5 shrink-0 text-slate-blue-700 transition-transform duration-base motion-reduce:transition-none",
                    isOpen && "rotate-180 text-primary"
                  )}
                  aria-hidden="true"
                />
              </button>
            </h3>

            {isOpen ? (
              <div id={panelId} role="region" aria-labelledby={triggerId} className="p25-expand">
                <div className="min-h-0 overflow-hidden">
                  <p className="max-w-3xl whitespace-pre-line pb-5 pr-10 text-[15px] leading-relaxed text-ink-slate">
                    {item.answer}
                  </p>
                </div>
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
  title?: string;
}

/** Questions grouped by who is asking. The groups are the FAQ categories set in the CMS. */
export function HomepageFaqSection({ items, title = "Frequently Asked Questions" }: HomepageFaqSectionProps) {
  const groups = React.useMemo(
    () => [...new Set(items.map((item) => item.categoryName).filter((name): name is string => Boolean(name)))],
    [items]
  );
  const [group, setGroup] = React.useState<string | null>(null);
  if (items.length === 0) return null;
  const visible = group ? items.filter((item) => item.categoryName === group) : items.slice(0, 6);

  return (
    <section id="homepage-faq" className="lsf-section-white border-b-0">
      <Container width="standard" className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <h2 className="lsf-section-heading text-balance">{title}</h2>
          {groups.length > 1 ? (
            <div
              role="group"
              aria-label="Question topics"
              className="no-scrollbar relative -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 lg:flex-col lg:items-start lg:gap-0"
            >
              {[null, ...groups].map((name) => (
                <button
                  key={name ?? "all"}
                  type="button"
                  aria-pressed={group === name}
                  onClick={() => setGroup(name)}
                  className={cn(
                    "h-11 shrink-0 rounded-md border px-3.5 text-sm font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:rounded-none lg:border-0 lg:border-l-[3px] lg:pl-4",
                    group === name
                      ? "border-primary bg-primary text-primary-foreground lg:bg-transparent lg:font-bold lg:text-primary"
                      : "border-border-strong bg-surface text-foreground hover:text-primary lg:border-border lg:bg-transparent"
                  )}
                >
                  {name ?? "Most asked"}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mt-5 lg:col-span-8 lg:mt-0">
          <FAQAccordion key={group ?? "all"} items={visible} />
          <p className="mt-4 flex flex-wrap items-center gap-x-6 text-sm font-semibold">
            {[
              { href: "/faq", label: "View all FAQs" },
              { href: "/help", label: "Help Center" },
              { href: "/contact", label: "Contact us" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {link.label}
              </Link>
            ))}
          </p>
        </div>
      </Container>
    </section>
  );
}
