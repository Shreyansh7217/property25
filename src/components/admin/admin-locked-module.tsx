import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** The one screen shown for every module that is switched off in this release. */
export function AdminLockedModule({
  testId,
  heading,
  needs,
  note,
  action,
}: {
  testId: string;
  heading: string;
  /** What has to happen before the module can be opened. */
  needs: string;
  /** What keeps working, or what is switched off meanwhile. */
  note: string;
  action: { href: string; label: string; icon?: ReactNode };
}) {
  return (
    <div className="mx-auto max-w-2xl py-4 sm:py-8" data-testid={testId}>
      <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-burgundy-200 bg-ivory-100 text-burgundy-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <Badge variant="outline" className="border-burgundy-200 bg-ivory-50 text-burgundy-700">
            Feature locked
          </Badge>
        </div>

        <h2 className="mt-5 font-display text-xl font-bold text-p25-neutral-900 sm:text-2xl">
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-blue-700">{needs}</p>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50 p-4 text-sm leading-6 text-p25-neutral-900">
          <Info className="mt-1 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
          <p>{note}</p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/admin"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-burgundy-700 px-5 text-sm font-semibold text-white shadow-subtle transition hover:bg-burgundy-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Admin Dashboard
          </Link>
          <Link
            href={action.href}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-p25-neutral-200 bg-surface px-4 text-sm font-semibold text-p25-neutral-900 transition hover:bg-ivory-50"
          >
            {action.icon}
            {action.label}
          </Link>
        </div>
      </div>
    </div>
  );
}
