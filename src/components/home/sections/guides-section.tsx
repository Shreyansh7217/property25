import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { isStockImage } from "@/lib/home/homepage-inventory";
import type { PublicEditorialArticleSummary } from "@/modules/website/service";
import { cn } from "@/lib/utils/cn";
import { MoreLink } from "./section-parts";

export interface GuidesAndInsightsSectionProps {
  articles?: readonly PublicEditorialArticleSummary[];
  title?: string;
}

function articleHref(article: PublicEditorialArticleSummary): string {
  if (article.contentType === "GUIDE") return `/guides/${article.slug}`;
  if (article.contentType === "HELP") return `/help/${article.slug}`;
  return `/blog/${article.slug}`;
}

const meta = (article: PublicEditorialArticleSummary) =>
  `${article.category.name}, ${article.readingTimeMinutes} min read`;

/**
 * Led by type, not pictures. A cover appears only when an editor uploaded one, because the stock
 * covers are the category and city photographs already used further up the page.
 */
export function GuidesAndInsightsSection({ articles = [], title = "Guides worth reading first" }: GuidesAndInsightsSectionProps) {
  const [lead, ...rest] = articles;
  if (!lead) return null;
  const cover = isStockImage(lead.coverImageUrl) ? null : lead.coverImageUrl;

  return (
    <section id="guides-and-insights" className="lsf-section-white border-b-0">
      <Container width="standard">
        <div className="flex flex-wrap items-end justify-between gap-x-8 border-b-[3px] border-foreground pb-3">
          <h2 className="lsf-section-heading text-balance">{title}</h2>
          <div className="flex gap-6">
            <MoreLink href="/guides">Guides</MoreLink>
            <MoreLink href="/blog">All articles</MoreLink>
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-12 lg:gap-12">
          <article className={cn("group relative pt-6", rest.length ? "lg:col-span-6" : "lg:col-span-12")}>
            {cover ? (
              <MarketplaceImage
                src={cover}
                alt={lead.coverImageAlt || ""}
                fallbackVariant="category"
                aspectClassName="aspect-[16/9]"
                sizes="(max-width: 1024px) 100vw, 600px"
                className="mb-5 rounded-lg"
              />
            ) : null}
            <p className="text-sm font-medium text-slate-blue-700">{meta(lead)}</p>
            <h3 className="mt-2 text-balance font-display text-2xl font-bold leading-tight text-foreground sm:text-[2rem]">
              <Link
                href={articleHref(lead)}
                className="underline-offset-4 after:absolute after:inset-0 group-hover:text-primary group-hover:underline focus-visible:outline-none focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {lead.title}
              </Link>
            </h3>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-slate">{lead.excerpt}</p>
          </article>

          {rest.length ? (
            <ul className="mt-6 lg:col-span-6 lg:mt-0">
              {rest.map((article) => (
                <li key={article.id} className="border-t border-border first:border-t lg:first:border-t-0">
                  <Link
                    href={articleHref(article)}
                    className="group block py-4 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:py-5"
                  >
                    <span className="block font-display text-base font-bold leading-snug text-foreground underline-offset-4 group-hover:text-primary group-hover:underline sm:text-lg">
                      {article.title}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{meta(article)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
