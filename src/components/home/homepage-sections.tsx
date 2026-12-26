import Link from "next/link";
import { ArrowRight, ClipboardCheck, MapPin, Search, Send } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";

export {
  NeighborhoodDiscoverySection,
  NeighborhoodDiscoverySection as LocalityDiscoverySection,
} from "@/components/home/sections/locality-section";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    icon: MapPin,
    title: "Explore Locations",
    description:
      "Select a major metro or search across India's 28 States, 8 Union Territories, districts, and neighborhoods.",
    href: "/cities",
    cta: "Browse locations",
  },
  {
    step: "02",
    icon: Search,
    title: "Filter With Precision",
    description:
      "Choose Buy, Rent, Commercial, Projects, PG, or Plots and narrow by budget, BHK, and possession stage.",
    href: "/properties",
    cta: "Open search",
  },
  {
    step: "03",
    icon: ClipboardCheck,
    title: "Compare Structured Details",
    description:
      "Evaluate carpet area, Indian Rupee pricing, per-sq.ft. rates, furnishing, floor, and available RERA details.",
    href: "/properties?purpose=buy&category=residential",
    cta: "Inspect listings",
  },
  {
    step: "04",
    icon: Send,
    title: "Enquire or List Directly",
    description:
      "Send a direct enquiry on any listing page, or submit your own property details for editorial review.",
    href: "/post-property",
    cta: "Submit a listing",
  },
] as const;

/**
 * SECTION 10: How property25 Works — 4-Step Architectural Flow (UI-10 Phase 18)
 * Clean horizontal hairline progression on desktop, vertical crisp rhythm on mobile.
 */
export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="lsf-section-white">
      <div className="container space-y-9">
        <SectionHeading
          eyebrow="Simple Workflow"
          title="How property25 Works"
          description="Four straightforward steps from Pan-India location discovery to structured comparison and direct enquiry."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/how-it-works">
                <span>Learn More</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <ol className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="group relative flex flex-col justify-between border-t-2 border-border pt-5 transition-colors duration-fast hover:border-accent"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-accent tabular-nums">
                      Step {item.step}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-section text-primary transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle group-hover:text-accent">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-slate">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Link
                  href={item.href}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
