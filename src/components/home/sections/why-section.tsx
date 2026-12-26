import Link from "next/link";
import { Container } from "@/components/layout/primitives";

/** Each point describes something a visitor can check on the site today. */
const POINTS = [
  { title: "Areas kept apart", text: "Carpet, built-up, super built-up and plot area each have their own line, so rates compare like for like." },
  { title: "Prices written out", text: "Asking price in lakh and crore, with rent, deposit and maintenance shown separately where the advertiser gives them." },
  { title: "Reviewed before it goes live", text: "A moderator checks every listing request. Only listings that pass a further check carry a verified mark." },
  { title: "Straight to the advertiser", text: "Your enquiry goes to the owner, broker or builder who posted the listing." },
  { title: "Four homes, side by side", text: "Compare up to four properties on price, area, floor, facing and possession." },
  { title: "Beyond the metros", text: "Search by city, town, district or state. The directory is wider than the listings in it, and we show which is which." },
] as const;

export function WhyChoosePlatformSection() {
  return (
    <section id="why-choose-platform" className="lsf-section-white border-b-0">
      <Container width="standard" className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <h2 className="lsf-section-heading text-balance">Why choose Property25</h2>
          <p className="mt-2 max-w-md text-base leading-relaxed text-ink-slate">
            The facts that decide a purchase, set out the same way on every listing.
          </p>
          <Link
            href="/how-it-works"
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            How it works
          </Link>
        </div>
        <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:col-span-8 lg:mt-1 lg:gap-y-8">
          {POINTS.map((point) => (
            <div key={point.title}>
              <dt className="font-display text-base font-bold text-foreground">{point.title}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-ink-slate">{point.text}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

export const TrustAndServicesSection = WhyChoosePlatformSection;
