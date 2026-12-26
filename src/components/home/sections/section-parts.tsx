import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function MoreLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 w-fit shrink-0 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <span>{children}</span>
      <ArrowRight
        className="size-4 transition-transform duration-fast group-hover:translate-x-0.5 motion-reduce:transform-none"
        aria-hidden="true"
      />
    </Link>
  );
}

/** Heading row for homepage sections: title, one optional line, one optional link. */
export function SectionHead({
  title,
  note,
  more,
  className,
}: {
  title: string;
  note?: React.ReactNode;
  more?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-1", className)}>
      <div className="max-w-2xl">
        <h2 className="lsf-section-heading text-balance">{title}</h2>
        {note ? <p className="mt-2 text-base leading-relaxed text-ink-slate">{note}</p> : null}
      </div>
      {more ? <MoreLink href={more.href}>{more.label}</MoreLink> : null}
    </div>
  );
}
