"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { BUY_BANDS, RENT_BANDS, budgetBandHref } from "@/lib/home/homepage-inventory";
import { cn } from "@/lib/utils/cn";

const MODES = [
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
] as const;

/** Height of the roofline, in pixels, at each edge between two bands. */
const ROOF = [96, 142, 188, 234, 280, 326];

/**
 * Price bands drawn as one rising roofline, the same slope as the logo. Heights show the order of
 * the bands, not how many homes there are. Phones get the same idea turned on its side.
 */
export function BudgetSection({ selectedCity }: { selectedCity?: string }) {
  const [mode, setMode] = React.useState<"buy" | "rent">("buy");
  const bands = mode === "buy" ? BUY_BANDS : RENT_BANDS;
  const city = selectedCity && selectedCity !== "ALL_INDIA" ? selectedCity : null;

  return (
    <section id="browse-by-budget" className="p25-inverse overflow-hidden bg-inverse pt-10 text-inverse-foreground sm:pt-14 lg:pt-16">
      <Container width="standard">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:max-w-[60%] lg:flex-col lg:items-start">
          <div>
            <h2 className="lsf-section-heading !text-white">Start with your budget</h2>
            <p className="mt-2 text-base leading-relaxed text-white/85">
              {`${mode === "buy" ? "Homes for sale" : "Homes to rent, by monthly rent"}${city ? ` in ${city}` : ""}.`}
            </p>
          </div>
          <div role="group" aria-label="Buy or rent" className="flex rounded-md border border-white/30 p-1">
            {MODES.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={mode === item.value}
                onClick={() => setMode(item.value)}
                className={cn(
                  "h-10 min-w-20 rounded px-5 text-sm font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  mode === item.value ? "bg-warm text-foreground" : "text-white hover:bg-white/10",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <ul className="mt-6 flex flex-col gap-1.5 pb-10 sm:pb-14 lg:-mt-32 lg:flex-row lg:items-end lg:gap-1 lg:pb-0">
          {bands.map((band, index) => {
            const left = ROOF[index]!;
            const right = ROOF[index + 1]!;
            return (
              <li key={`${mode}-${band.id}`} className="lg:pointer-events-none lg:flex-1">
                <Link
                  href={budgetBandHref(mode, band, selectedCity)}
                  prefetch={false}
                  style={
                    {
                      "--roof": `polygon(0 ${right - left}px, 100% 0, 100% 100%, 0 100%)`,
                      "--roof-height": `${right}px`,
                      "--step": `${64 + index * 9}%`,
                    } as React.CSSProperties
                  }
                  className={cn(
                    "group flex min-h-14 w-[var(--step)] items-center justify-between gap-3 bg-white/10 pl-4 pr-7 transition-colors duration-base [clip-path:polygon(0_0,100%_0,calc(100%-18px)_100%,0_100%)] hover:bg-primary focus-visible:bg-primary focus-visible:underline focus-visible:outline-none motion-reduce:transition-none",
                    "lg:pointer-events-auto lg:h-[var(--roof-height)] lg:w-full lg:flex-col lg:items-start lg:justify-end lg:gap-2 lg:p-5 lg:[clip-path:var(--roof)]",
                  )}
                >
                  <span className="font-display text-base font-bold leading-tight text-white sm:text-lg lg:text-xl">{band.label}</span>
                  <ArrowRight
                    className="size-5 shrink-0 text-white/80 transition-transform duration-fast group-hover:translate-x-1 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
