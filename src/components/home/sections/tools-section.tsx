import Link from "next/link";
import {
  Calculator,
  LandPlot,
  PiggyBank,
  ReceiptText,
  Scale,
  Stamp,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { SectionHead } from "./section-parts";

const TOOLS: readonly { title: string; description: string; href: string; icon: LucideIcon }[] = [
  { title: "Home Loan EMI Calculator", description: "Monthly instalment, interest and principal", href: "/resources/emi-calculator", icon: Calculator },
  { title: "Affordability Calculator", description: "The price your income can support", href: "/resources/affordability-calculator", icon: Wallet },
  { title: "Down Payment Calculator", description: "Deposit, loan amount and EMI together", href: "/resources/down-payment-calculator", icon: PiggyBank },
  { title: "Stamp Duty Calculator", description: "Duty and fees for states with checked rates", href: "/resources/stamp-duty-calculator", icon: Stamp },
  { title: "Buying Cost Calculator", description: "Everything you pay beyond the price", href: "/resources/buying-cost-calculator", icon: ReceiptText },
  { title: "Land Area Converter", description: "Sq.ft., sq.yd., acre, bigha and guntha", href: "/resources/area-converter", icon: LandPlot },
  { title: "Rental Yield Calculator", description: "Gross and net return on a let property", href: "/resources/rental-yield-calculator", icon: TrendingUp },
  { title: "Home Loan Comparison", description: "Two to four loan quotes side by side", href: "/resources/home-loan-comparison", icon: Scale },
];

export interface PropertyServicesSectionProps {
  title?: string;
  description?: string;
}

/** Links to the working calculators. The calculators themselves are untouched. */
export function PropertyServicesSection({
  title = "Work out the numbers first",
  description,
}: PropertyServicesSectionProps = {}) {
  return (
    <section id="property-services" className="lsf-section-warm border-b-0">
      <Container width="standard" className="space-y-6 lg:space-y-8">
        <SectionHead title={title} note={description} more={{ href: "/resources", label: "All property tools" }} />
        <ul className="grid gap-x-8 border-t border-border-strong/60 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <li key={tool.href} className="border-b border-border-strong/60">
              <Link
                href={tool.href}
                className="group flex h-full items-start gap-3.5 py-4 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-col lg:gap-3 lg:py-6"
              >
                <tool.icon
                  className="mt-0.5 size-6 shrink-0 stroke-[1.6] text-primary transition-transform duration-base group-hover:-translate-y-0.5 motion-reduce:transform-none lg:mt-0 lg:size-7"
                  aria-hidden="true"
                />
                <span>
                  <span className="block font-display text-base font-bold leading-snug text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">
                    {tool.title}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-ink-slate">{tool.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
