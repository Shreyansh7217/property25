/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { EditorialBlockInput } from "@/validations/website-content";

export interface ArticleTocEntry {
  id: string;
  text: string;
  level: "h2" | "h3";
}

function slugifyHeading(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return base ? `${base}-${index + 1}` : `section-${index + 1}`;
}

export function extractArticleTableOfContents(blocks: EditorialBlockInput[]): ArticleTocEntry[] {
  const entries: ArticleTocEntry[] = [];
  blocks.forEach((block, index) => {
    if (block.type === "heading") {
      entries.push({
        id: block.anchorId ?? slugifyHeading(block.text, index),
        text: block.text,
        level: block.level === 3 ? "h3" : "h2",
      });
    }
  });
  return entries;
}

export function EditorialBlocksRenderer({ blocks }: { blocks: EditorialBlockInput[] }) {
  return (
    <div className="lsf-prose">
      {blocks.map((block, index) => {
        const key = block.id || `block-${index}`;

        switch (block.type) {
          case "heading": {
            const anchorId = block.anchorId ?? slugifyHeading(block.text, index);
            if (block.level === 2) {
              return (
                <h2
                  key={key}
                  id={anchorId}
                  className="scroll-mt-24 pt-4 font-display text-2xl font-bold tracking-[-0.02em] text-foreground"
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={key}
                id={anchorId}
                className="scroll-mt-24 pt-2 font-display text-xl font-bold tracking-[-0.015em] text-foreground"
              >
                {block.text}
              </h3>
            );
          }

          case "paragraph":
            return (
              <p
                key={key}
                className="break-words text-[15px] leading-[1.78] text-ink-slate sm:text-base"
              >
                {block.text}
              </p>
            );

          case "list":
            if (block.style === "numbered") {
              return (
                <ol
                  key={key}
                  className="list-decimal space-y-2.5 pl-6 text-[15px] leading-[1.75] text-ink-slate sm:text-base"
                >
                  {block.items.map((item, idx) => (
                    <li key={idx} className="pl-1">
                      {item}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul
                key={key}
                className="list-disc space-y-2.5 pl-6 text-[15px] leading-[1.75] text-ink-slate sm:text-base"
              >
                {block.items.map((item, idx) => (
                  <li key={idx} className="pl-1">
                    {item}
                  </li>
                ))}
              </ul>
            );

          case "quote":
            return (
              <blockquote
                key={key}
                className="rounded-2xl border border-border border-l-4 border-l-primary bg-warm p-6 text-foreground"
              >
                <p className="font-display text-lg font-medium italic leading-relaxed">
                  &ldquo;{block.quote}&rdquo;
                </p>
                {block.attribution ? (
                  <footer className="mt-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground not-italic">
                    — {block.attribution}
                  </footer>
                ) : null}
              </blockquote>
            );

          case "callout": {
            const toneStyles: Record<string, string> = {
              info: "border-primary/20 bg-warm/70 text-foreground",
              warning: "border-amber-200 bg-amber-50 text-amber-950",
              tip: "border-emerald-200 bg-emerald-50 text-emerald-950",
              disclaimer: "border-border bg-section text-foreground",
            };
            const badgeStyles: Record<string, string> = {
              info: "bg-primary-subtle text-primary",
              warning: "bg-amber-200/80 text-amber-900",
              tip: "bg-emerald-100 text-emerald-800",
              disclaimer: "bg-surface-muted text-muted-foreground",
            };
            return (
              <div
                key={key}
                className={`rounded-2xl border p-5 ${toneStyles[block.tone] ?? toneStyles.info}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      badgeStyles[block.tone] ?? badgeStyles.info
                    }`}
                  >
                    {block.tone}
                  </span>
                  <h4 className="font-display text-base font-bold">{block.title}</h4>
                </div>
                <p className="mt-2 text-sm leading-relaxed opacity-90">{block.body}</p>
              </div>
            );
          }

          case "checklist":
            return (
              <div
                key={key}
                className="rounded-2xl border border-border bg-section/60 p-6"
              >
                {block.title ? (
                  <h4 className="mb-3.5 font-display text-base font-bold text-foreground">
                    {block.title}
                  </h4>
                ) : null}
                <ul className="space-y-2.5">
                  {block.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );

          case "table":
            return (
              <div
                key={key}
                className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <table className="min-w-full divide-y divide-border text-left text-sm">
                  <thead className="bg-warm/65">
                    <tr>
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-foreground"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-warm/30">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="break-words px-4 py-3 text-ink-slate">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "image":
            return (
              <figure
                key={key}
                className="overflow-hidden rounded-2xl border border-border bg-surface-muted"
              >
                <img
                  src={block.url}
                  alt={block.alt}
                  className="max-h-[420px] w-full object-cover"
                  loading="lazy"
                />
                {block.caption ? (
                  <figcaption className="border-t border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground">
                    {block.caption}
                  </figcaption>
                ) : null}
              </figure>
            );

          case "cta":
            return (
              <div
                key={key}
                className="p25-inverse flex flex-col justify-between gap-4 rounded-2xl border border-inverse bg-inverse p-6 text-inverse-foreground shadow-card sm:flex-row sm:items-center"
              >
                <div>
                  <h4 className="font-display text-lg font-bold text-white">{block.heading}</h4>
                  {block.description ? (
                    <p className="mt-1 text-sm text-inverse-foreground/85">{block.description}</p>
                  ) : null}
                </div>
                <Link
                  href={block.buttonHref}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary-hover"
                >
                  <span>{block.buttonLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
