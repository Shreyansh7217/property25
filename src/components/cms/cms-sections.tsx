/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  FileCheck2,
  Info,
  Layers,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArticleTableOfContents,
  EditorialBreadcrumbs,
  EditorialFaqAccordion,
  EditorialPageHero,
} from "@/components/website/editorial-primitives";
import type { CmsPageInput, CmsSectionInput } from "@/validations/cms";

type PublishedSection = CmsPageInput["sections"][number];

const LEGAL_SLUGS = new Set([
  "privacy-policy",
  "terms-and-conditions",
  "cookie-policy",
  "disclaimer",
  "listing-policy",
  "grievance-redressal",
]);

function safeBackground(url: string) {
  const safeSrc =
    url.startsWith("/images/") && !url.startsWith("//")
      ? url
      : new URL(url).toString();
  return `url(${JSON.stringify(safeSrc)})`;
}

const HANDLED_TOP_TYPES = new Set([
  "HERO",
  "SPLIT_HERO",
  "CATEGORY_SHOWCASE",
  "LOCATION_SHOWCASE",
  "CATEGORY_BROWSE_CONFIG",
]);

const ABOUT_CAPABILITIES = [
  {
    title: "Structured Property Search",
    description:
      "Filter verified residential, commercial, and land listings by city, locality, budget, BHK, and possession stage.",
    href: "/properties",
    cta: "Browse Properties",
    icon: Compass,
  },
  {
    title: "City & Locality Discovery",
    description:
      "Explore major Indian property hubs, growing corridors, and locality pages backed by structured location data.",
    href: "/cities",
    cta: "Explore Cities",
    icon: MapPin,
  },
  {
    title: "Category & Project Hubs",
    description:
      "Navigate dedicated directories for apartments, villas, commercial offices, plots, and new residential developments.",
    href: "/projects",
    cta: "Explore New Projects",
    icon: Building2,
  },
  {
    title: "Property Categories",
    description:
      "Compare buying, renting, PG / co-living, and land categories with clear specifications and transparent layouts.",
    href: "/categories",
    cta: "Browse Categories",
    icon: Layers,
  },
  {
    title: "Guides & Financial Tools",
    description:
      "Use EMI, affordability, regional area conversion, and rental yield calculators alongside editorial property guides.",
    href: "/resources",
    cta: "Open Calculators",
    icon: Calculator,
  },
  {
    title: "Direct Support & Moderation",
    description:
      "Submit listing requests, report inaccurate listings, or reach our platform support desk through structured tickets.",
    href: "/contact",
    cta: "Contact Support",
    icon: MessageSquare,
  },
] as const;

const LEGAL_POLICY_LINKS = [
  { slug: "privacy-policy", label: "Privacy Policy" },
  { slug: "terms-and-conditions", label: "Terms & Conditions" },
  { slug: "cookie-policy", label: "Cookie Policy" },
  { slug: "disclaimer", label: "Disclaimer" },
  { slug: "listing-policy", label: "Listing & Moderation Policy" },
  { slug: "grievance-redressal", label: "Grievance Redressal" },
] as const;

export function CmsDynamicPageRenderer({
  page,
  supplementalNotice,
}: {
  page: CmsPageInput & { isPreview?: boolean; updatedAt?: string };
  supplementalNotice?: { heading: string; paragraphs: readonly string[] } | null;
}) {
  const sorted = [...page.sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const firstEnabled = sorted.find((s) => s.isEnabled);
  const hasTopHero =
    firstEnabled?.type === "HERO" || firstEnabled?.type === "SPLIT_HERO";
  const isLegalPage =
    LEGAL_SLUGS.has(page.slug) ||
    sorted.some((s) => s.isEnabled && s.type === "LEGAL_DOCUMENT");
  const isAboutPage = page.slug === "about";

  const breadcrumbs = isLegalPage
    ? [{ label: "Legal & Policies" }, { label: page.title }]
    : [{ label: page.title }];

  const remainingSections = sorted.filter(
    (s) => s.isEnabled && (!hasTopHero || s.key !== firstEnabled?.key)
  );
  const lastRemaining = remainingSections[remainingSections.length - 1];
  const trailingAboutCta =
    isAboutPage &&
    lastRemaining &&
    (lastRemaining.type === "CTA" || lastRemaining.type === "CONTACT_SUPPORT_CTA")
      ? lastRemaining
      : null;

  return (
    <article className="min-h-[60vh] bg-section pb-16">
      {page.isPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 py-2.5 text-xs font-medium text-amber-950">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <span>
              CMS Draft Preview Mode — Viewing unpublished draft state for{" "}
              <strong className="font-mono">/{page.slug}</strong>
            </span>
            <Link
              href="/admin/website/pages"
              className="font-semibold text-amber-900 underline hover:text-primary"
            >
              Return to Page Builder
            </Link>
          </div>
        </div>
      ) : null}

      {hasTopHero && firstEnabled ? (
        <CmsSectionView section={firstEnabled} breadcrumbs={breadcrumbs} />
      ) : (
        <EditorialPageHero
          breadcrumbs={breadcrumbs}
          badge={isLegalPage ? "Platform Policy & Governance" : "property25"}
          title={page.title}
          description={page.summary}
          containerWidth={isLegalPage ? "reading" : "default"}
        />
      )}

      <div className="space-y-4 pt-6 sm:pt-8">
        {supplementalNotice ? (
          <section
            aria-labelledby="supplemental-policy-notice-heading"
            className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8"
          >
            <div className="rounded-2xl border border-border border-l-4 border-l-primary bg-surface p-6 shadow-subtle sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                Platform Privacy Supplement
              </p>
              <h2
                id="supplemental-policy-notice-heading"
                className="mt-1.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                {supplementalNotice.heading}
              </h2>
              <div className="mt-4 space-y-3.5 max-w-[72ch] text-sm leading-7 text-ink-slate sm:text-[15px]">
                {supplementalNotice.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {remainingSections
          .filter((section) => section !== trailingAboutCta)
          .map((section) => (
            <CmsSectionView key={section.key} section={section} />
          ))}

        {isLegalPage ? (
          <section
            aria-label="Related legal and policy documents"
            className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 lg:px-8"
          >
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                    Platform Governance
                  </p>
                  <h2 className="mt-0.5 font-display text-base font-bold text-foreground">
                    Related Property25 Policies &amp; Disclosures
                  </h2>
                </div>
                <Link
                  href="/contact"
                  className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Contact Support or Grievance Desk →
                </Link>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {LEGAL_POLICY_LINKS.map((policy) => {
                  const isCurrent = policy.slug === page.slug;
                  return (
                    <Link
                      key={policy.slug}
                      href={`/${policy.slug}`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={
                        isCurrent
                          ? "rounded-lg border border-primary bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary"
                          : "rounded-lg border border-border bg-warm/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      }
                    >
                      {policy.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        {isAboutPage ? (
          <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:p-10">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                  Platform Ecosystem
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Built for Transparent Property Discovery
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-slate">
                  Navigate active public tools, location directories, and support workflows available across property25 today.
                </p>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ABOUT_CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <Link
                      key={cap.href}
                      href={cap.href}
                      className="group flex flex-col justify-between rounded-2xl border border-border bg-warm/50 p-5 transition-all hover:border-primary/40 hover:bg-surface hover:shadow-subtle"
                    >
                      <div>
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 font-display text-base font-bold text-foreground group-hover:text-primary">
                          {cap.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                          {cap.description}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <span>{cap.cta}</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        {trailingAboutCta ? <CmsSectionView section={trailingAboutCta} /> : null}
      </div>
    </article>
  );
}

export function CmsSections({ sections }: { sections: readonly PublishedSection[] }) {
  const visibleSections = sections.filter(
    (section) => section.isEnabled && !HANDLED_TOP_TYPES.has(section.type)
  );
  if (visibleSections.length === 0) return null;
  return (
    <div className="space-y-8">
      {visibleSections.map((section) => (
        <CmsSectionView key={section.key} section={section} />
      ))}
    </div>
  );
}

export function CmsSectionView({
  section,
  breadcrumbs,
}: {
  section: CmsSectionInput;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}) {
  if (!section.isEnabled) return null;

  if (section.type === "HERO") {
    return (
      <section className="relative isolate overflow-hidden border-b border-border bg-surface">
        {section.payload.imageUrl ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-cover bg-center opacity-10"
            style={{ backgroundImage: safeBackground(section.payload.imageUrl) }}
          />
        ) : null}
        <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          {breadcrumbs ? <EditorialBreadcrumbs items={breadcrumbs} className="mb-5" /> : null}
          {section.payload.eyebrow ? (
            <span className="inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              {section.payload.eyebrow}
            </span>
          ) : null}
          <h1 className="mt-3 max-w-4xl font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            {section.payload.heading}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-slate sm:text-lg">
            {section.payload.description}
          </p>
          {section.payload.buttonLabel && section.payload.buttonHref ? (
            <div className="mt-7">
              <Button asChild size="lg" variant="primary" className="gap-2 font-semibold">
                <Link href={section.payload.buttonHref}>
                  <span>{section.payload.buttonLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (section.type === "SPLIT_HERO") {
    const isLeftImage = section.payload.imagePosition === "left";
    return (
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-9 sm:px-6 sm:py-11 lg:px-8 lg:py-14">
          {breadcrumbs ? <EditorialBreadcrumbs items={breadcrumbs} className="mb-5" /> : null}
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div
              className={`space-y-4 lg:col-span-7 ${
                isLeftImage ? "lg:order-2" : "lg:order-1"
              }`}
            >
              {section.payload.eyebrow ? (
                <span className="inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {section.payload.eyebrow}
                </span>
              ) : null}
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {section.payload.heading}
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-ink-slate sm:text-lg">
                {section.payload.description}
              </p>
              {section.payload.badges && section.payload.badges.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {section.payload.badges.map((b) => (
                    <span
                      key={b}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/70 px-3 py-1 text-xs font-medium text-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {b}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {section.payload.primaryButtonLabel && section.payload.primaryButtonHref ? (
                  <Button asChild size="lg" variant="primary" className="gap-2 font-semibold shadow-subtle">
                    <Link href={section.payload.primaryButtonHref}>
                      <span>{section.payload.primaryButtonLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
                {section.payload.secondaryButtonLabel && section.payload.secondaryButtonHref ? (
                  <Button asChild size="lg" variant="outline">
                    <Link href={section.payload.secondaryButtonHref}>
                      {section.payload.secondaryButtonLabel}
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>

            <div
              className={`lg:col-span-5 ${
                isLeftImage ? "lg:order-1" : "lg:order-2"
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-card">
                <img
                  src={section.payload.imageUrl}
                  alt={section.payload.imageAlt}
                  className="aspect-[4/3] w-full object-cover"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "TEXT") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:p-10">
          {section.heading ? (
            <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-foreground">
              {section.heading}
            </h2>
          ) : null}
          <p className="max-w-[72ch] whitespace-pre-wrap text-sm leading-7 text-ink-slate sm:text-base">
            {section.payload.body}
          </p>
        </div>
      </section>
    );
  }

  if (section.type === "TEXT_IMAGE") {
    const isLeftImage = section.payload.imagePosition === "left";
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
          <div
            className={`space-y-4 lg:col-span-7 ${
              isLeftImage ? "lg:order-2" : "lg:order-1"
            }`}
          >
            {section.payload.eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {section.payload.eyebrow}
              </p>
            ) : null}
            {section.heading ? (
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {section.heading}
              </h2>
            ) : null}
            <p className="max-w-[68ch] whitespace-pre-wrap text-sm leading-7 text-ink-slate sm:text-base">
              {section.payload.body}
            </p>
            {section.payload.bulletPoints && section.payload.bulletPoints.length > 0 ? (
              <ul className="space-y-2.5 pt-2 text-sm text-foreground">
                {section.payload.bulletPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {section.payload.buttonLabel && section.payload.buttonHref ? (
              <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <Link href={section.payload.buttonHref}>
                    <span>{section.payload.buttonLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>

          <figure
            className={`overflow-hidden rounded-2xl border border-border bg-surface-muted lg:col-span-5 ${
              isLeftImage ? "lg:order-1" : "lg:order-2"
            }`}
          >
            <img
              src={section.payload.imageUrl}
              alt={section.payload.imageAlt}
              className="aspect-[16/11] w-full object-cover"
              loading="lazy"
            />
            {section.payload.imageCaption ? (
              <figcaption className="border-t border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground">
                {section.payload.imageCaption}
              </figcaption>
            ) : null}
          </figure>
        </div>
      </section>
    );
  }

  if (section.type === "FEATURE_GRID") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        {section.heading ? (
          <h2 className="mb-5 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {section.heading}
          </h2>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {section.payload.items.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-border bg-surface p-6 shadow-subtle transition-colors hover:border-primary/35"
            >
              <div className="mb-3.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === "PROCESS_STEPS") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:p-10">
          {section.payload.eyebrow ? (
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              {section.payload.eyebrow}
            </p>
          ) : null}
          {section.heading ? (
            <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {section.heading}
            </h2>
          ) : null}
          {section.payload.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {section.payload.description}
            </p>
          ) : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {section.payload.steps.map((st) => (
              <div
                key={st.stepNumber}
                className="flex flex-col justify-between rounded-2xl border border-border bg-warm/50 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                      {st.stepNumber}
                    </span>
                    {st.badgeLabel ? (
                      <Badge variant="outline" className="bg-surface text-[10px]">
                        {st.badgeLabel}
                      </Badge>
                    ) : null}
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-foreground">
                    {st.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {st.description}
                  </p>
                </div>
                {st.ctaLabel && st.ctaHref ? (
                  <div className="mt-4 pt-2">
                    <Link
                      href={st.ctaHref}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>{st.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "ROLE_ECOSYSTEM") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        {section.payload.eyebrow ? (
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {section.payload.eyebrow}
          </p>
        ) : null}
        {section.heading ? (
          <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {section.heading}
          </h2>
        ) : null}
        {section.payload.description ? (
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {section.payload.description}
          </p>
        ) : null}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {section.payload.roles.map((r) => (
            <div
              key={r.roleKey}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-colors hover:border-primary/40"
            >
              <div>
                {r.imageUrl ? (
                  <img
                    src={r.imageUrl}
                    alt={r.title}
                    className="aspect-[16/9] w-full object-cover"
                    loading="lazy"
                  />
                ) : null}
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="bg-warm/60 text-[10px] font-bold text-slate-blue-700">
                      {r.roleKey}
                    </Badge>
                    {r.subtitle ? (
                      <span className="text-[11px] text-muted-foreground">{r.subtitle}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-2.5 font-display text-lg font-bold text-foreground">
                    {r.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {r.description}
                  </p>
                  {r.highlights.length > 0 ? (
                    <ul className="mt-3.5 space-y-2 text-xs text-ink-slate">
                      {r.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
              <div className="border-t border-border bg-warm/40 px-6 py-3.5">
                <Link
                  href={r.ctaHref}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <span>{r.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === "CALLOUT") {
    const toneCls =
      section.payload.tone === "warning"
        ? "border-amber-200 bg-amber-50/70"
        : section.payload.tone === "compliance"
          ? "border-emerald-200 bg-emerald-50/70"
          : "border-primary/20 bg-warm/70";
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
        <div className={`rounded-2xl border p-6 shadow-subtle ${toneCls}`}>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                {section.payload.badgeLabel ? (
                  <Badge variant="outline" className="bg-surface text-[11px] text-foreground">
                    {section.payload.badgeLabel}
                  </Badge>
                ) : null}
                {section.heading ? (
                  <h2 className="font-display text-lg font-bold text-foreground">
                    {section.heading}
                  </h2>
                ) : null}
              </div>
              <p className="max-w-4xl text-sm leading-relaxed text-ink-slate">
                {section.payload.body}
              </p>
            </div>
            {section.payload.buttonLabel && section.payload.buttonHref ? (
              <Button asChild size="sm" variant="outline" className="shrink-0 bg-surface">
                <Link href={section.payload.buttonHref}>{section.payload.buttonLabel}</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "IMAGE_GALLERY") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        {section.heading ? (
          <h2 className="mb-2 font-display text-2xl font-extrabold tracking-tight text-foreground">
            {section.heading}
          </h2>
        ) : null}
        {section.payload.description ? (
          <p className="mb-5 text-sm text-muted-foreground">{section.payload.description}</p>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {section.payload.items.map((img, idx) => (
            <figure
              key={`${img.url}-${idx}`}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
            >
              <img
                src={img.url}
                alt={img.alt}
                className="aspect-[16/10] w-full object-cover"
                loading="lazy"
              />
              {img.caption ? (
                <figcaption className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                  {img.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === "VIDEO_SECTION") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
          {section.heading ? (
            <h2 className="font-display text-2xl font-extrabold text-foreground">{section.heading}</h2>
          ) : null}
          {section.payload.description ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{section.payload.description}</p>
          ) : null}
          <div className="mt-5 overflow-hidden rounded-2xl border border-border">
            <img
              src={section.payload.posterImageUrl}
              alt={section.payload.posterAlt}
              className="aspect-[16/8] w-full object-cover"
              loading="lazy"
            />
          </div>
          {section.payload.caption ? (
            <p className="mt-3 text-xs text-muted-foreground">{section.payload.caption}</p>
          ) : null}
        </div>
      </section>
    );
  }

  if (section.type === "EDITORIAL_HIGHLIGHTS") {
    const targetHref =
      section.payload.ctaHref ??
      (section.payload.sourceType === "GUIDE"
        ? "/guides"
        : section.payload.sourceType === "HELP"
          ? "/help"
          : "/blog");
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:flex-row sm:items-center sm:p-8">
          <div>
            {section.payload.eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                {section.payload.eyebrow}
              </p>
            ) : null}
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-foreground sm:text-2xl">
              {section.heading ?? "Explore Real Estate Insights & Guides"}
            </h2>
            {section.payload.description ? (
              <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                {section.payload.description}
              </p>
            ) : null}
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href={targetHref}>
              {section.payload.ctaLabel ?? `Browse ${section.payload.sourceType}`}
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  if (section.type === "CONTACT_SUPPORT_CTA") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="p25-inverse rounded-2xl border border-inverse bg-inverse p-7 text-inverse-foreground shadow-card sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              {section.payload.eyebrow ? (
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-warm">
                  {section.payload.eyebrow}
                </p>
              ) : null}
              {section.heading ? (
                <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {section.heading}
                </h2>
              ) : null}
              <p className="max-w-2xl text-sm leading-relaxed text-inverse-foreground/85">
                {section.payload.description}
              </p>
              {section.payload.supportNote ? (
                <p className="pt-1 text-xs text-warm/90">{section.payload.supportNote}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="primary" size="lg" className="font-semibold shadow-subtle">
                <Link href={section.payload.primaryHref}>{section.payload.primaryLabel}</Link>
              </Button>
              {section.payload.secondaryLabel && section.payload.secondaryHref ? (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Link href={section.payload.secondaryHref}>
                    {section.payload.secondaryLabel}
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "LEGAL_DOCUMENT") {
    const isDraftReview = section.payload.reviewStatus === "DRAFT_REQUIRES_LEGAL_REVIEW";
    const clauseTocItems = section.payload.clauses.map((clause) => ({
      id: `clause-${clause.id}`,
      label: clause.title,
    }));

    return (
      <section className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Governance & Version Status Banner */}
          <div
            className={`rounded-2xl border p-5 text-xs leading-relaxed ${
              isDraftReview
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-emerald-200 bg-emerald-50 text-emerald-950"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                {isDraftReview ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                ) : (
                  <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                )}
                <span>
                  {isDraftReview
                    ? "Operational Policy Draft — Pending Formal Legal Review"
                    : "Approved Platform Policy"}
                </span>
              </span>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <Badge variant="outline" className="bg-surface font-mono text-foreground">
                  Version: {section.payload.documentVersion}
                </Badge>
                <Badge variant="outline" className="bg-surface font-mono text-foreground">
                  Effective: {section.payload.effectiveDate}
                </Badge>
                <Badge variant="outline" className="bg-surface font-mono text-foreground">
                  Updated: {section.payload.lastUpdatedDate}
                </Badge>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed opacity-90">
              {section.payload.reviewNotice}
            </p>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Sticky Clause Table of Contents */}
            {clauseTocItems.length > 1 ? (
              <aside className="lg:sticky lg:top-24 lg:col-span-4">
                <ArticleTableOfContents
                  items={clauseTocItems}
                  title="Policy Sections"
                />
              </aside>
            ) : null}

            {/* Legal Clauses Document Body */}
            <div
              className={`rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:p-10 ${
                clauseTocItems.length > 1 ? "lg:col-span-8" : "lg:col-span-12"
              }`}
            >
              {section.heading ? (
                <h2 className="border-b border-border pb-4 font-display text-2xl font-extrabold tracking-tight text-foreground">
                  {section.heading}
                </h2>
              ) : null}
              <div className="divide-y divide-border">
                {section.payload.clauses.map((clause) => (
                  <div
                    key={clause.id}
                    id={`clause-${clause.id}`}
                    className="scroll-mt-24 py-6 first:pt-4 last:pb-0"
                  >
                    <h3 className="font-display text-base font-bold text-foreground sm:text-lg">
                      {clause.title}
                    </h3>
                    <p className="mt-2.5 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-[1.75] text-ink-slate">
                      {clause.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "DIVIDER_SPACER") {
    const padCls =
      section.payload.spacing === "lg"
        ? "py-8"
        : section.payload.spacing === "sm"
          ? "py-2"
          : "py-5";
    return (
      <div className={`mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 ${padCls}`} aria-hidden="true">
        {section.payload.showLine ? <hr className="border-border" /> : null}
      </div>
    );
  }

  if (section.type === "CTA") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="p25-inverse flex flex-col justify-between gap-6 rounded-2xl border border-inverse bg-inverse p-7 text-inverse-foreground shadow-card sm:flex-row sm:items-center sm:p-10">
          <div>
            {section.heading ? (
              <h2 className="font-display text-2xl font-extrabold text-white">{section.heading}</h2>
            ) : null}
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-inverse-foreground/85">
              {section.payload.description}
            </p>
          </div>
          <Link
            href={section.payload.buttonHref}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary-hover"
          >
            <span>{section.payload.buttonLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  if (section.type === "FAQ") {
    const faqItems = section.payload.items.map((item, idx) => ({
      id: `${section.key}-${idx}`,
      question: item.question,
      answer: item.answer,
    }));

    return (
      <section className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="max-w-4xl">
          {section.heading ? (
            <h2 className="mb-5 font-display text-2xl font-extrabold tracking-tight text-foreground">
              {section.heading}
            </h2>
          ) : null}
          <EditorialFaqAccordion items={faqItems} />
        </div>
      </section>
    );
  }

  if (section.type === "IMAGE") {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
        <figure className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          <div
            role="img"
            aria-label={section.payload.alt}
            className="aspect-[16/7] bg-cover bg-center"
            style={{ backgroundImage: safeBackground(section.payload.url) }}
          />
          {section.payload.caption ? (
            <figcaption className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
              {section.payload.caption}
            </figcaption>
          ) : null}
        </figure>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-muted p-4 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>Configuration section ({section.type})</span>
      </div>
    </section>
  );
}
