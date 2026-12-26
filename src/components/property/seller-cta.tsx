import Link from "next/link";
import Image from "next/image";
import { Container } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";

export interface SellerCTAProps {
  heading?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  publicLaunchMode?: boolean;
}

const OWNER_POINTS = [
  "Save a draft at any step and finish it later",
  "A moderator reviews the listing before it goes live",
  "Enquiries from buyers and tenants arrive in your account",
] as const;

const REQUEST_POINTS = [
  "Tell us the location, area and asking price",
  "Our team reviews every request before anything is published",
] as const;

/** For owners: what listing here involves, and one clear action. */
export function SellerCTA({
  heading,
  description,
  ctaLabel,
  ctaHref = "/post-property",
  publicLaunchMode = false,
}: SellerCTAProps = {}) {
  const resolvedHeading =
    heading ??
    (publicLaunchMode
      ? "Have a Property to List?"
      : "List your property with Property25");
  const resolvedDescription =
    description ??
    (publicLaunchMode
      ? "Share details of your residential, commercial, or plotted property and our team will review your listing request before publishing."
      : "Selling or letting a home, office, shop or plot? Set out the details once, the way buyers and tenants compare them.");
  const resolvedCtaLabel =
    ctaLabel ??
    (publicLaunchMode ? "Submit Property Details" : "Post Your Property");

  return (
    <section id="post-property-cta" className="lsf-section-warm scroll-mt-20 border-b-0">
      <Container width="standard">
        <div className="lg:grid lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="lg:col-span-6">
            <h2 className="text-balance font-display text-[1.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-foreground sm:text-4xl">
              {resolvedHeading}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-slate">{resolvedDescription}</p>

            <ul className="mt-6 space-y-3 border-l-[3px] border-primary pl-5 text-[15px] leading-snug text-foreground">
              {(publicLaunchMode ? REQUEST_POINTS : OWNER_POINTS).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <div className="mt-7 flex flex-col gap-x-5 gap-y-2 sm:flex-row sm:items-center">
              <Button asChild variant="primary" size="lg">
                <Link href={ctaHref}>{resolvedCtaLabel}</Link>
              </Button>
              <Link
                href={publicLaunchMode ? "/contact" : "/for-owners"}
                className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {publicLaunchMode ? "Questions? Contact our team" : "How listing works for owners"}
              </Link>
            </div>
          </div>

          <div className="relative mt-8 aspect-[4/3] sm:aspect-[16/9] lg:col-span-6 lg:mt-0 lg:aspect-[5/4]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-primary [clip-path:polygon(0_100%,0_52px,84px_0,100%_0,100%_100%)] lg:[clip-path:polygon(0_100%,0_120px,189px_0,100%_0,100%_100%)]"
            />
            <div className="absolute inset-0 [clip-path:polygon(0_100%,0_60px,97px_0,100%_0,100%_100%)] lg:[clip-path:polygon(0_100%,0_134px,211px_0,100%_0,100%_100%)]">
              <Image
                src="/images/hero/luxury-living-interior.jpg"
                alt=""
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export const OwnerConversionSection = SellerCTA;
