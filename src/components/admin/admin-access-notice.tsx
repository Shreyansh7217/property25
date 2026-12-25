import Link from "next/link";
import { ArrowLeft, Home, LockKeyhole, ShieldAlert } from "lucide-react";

export function AdminAccessNotice({ area }: { area: string }) {
  return (
    <main className="min-h-screen bg-ivory-50 px-5 py-16 text-p25-neutral-900">
      <div className="mx-auto max-w-2xl rounded-2xl border border-p25-neutral-200 bg-surface p-8 shadow-card sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-burgundy-200 bg-burgundy-50 text-burgundy-700">
          <LockKeyhole className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-burgundy-700">
          Property25 · Access Restricted
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-p25-neutral-900 sm:text-3xl">
          {area} requires an administrator session
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-blue-700">
          Sign in with an account that has the required administrator permission to continue. Public
          registration cannot grant administrative access.
        </p>
        <div className="mt-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-6 text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            Administrative permissions are verified on the server on every request and consequential
            changes are recorded in the immutable audit log.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/admin/sign-in?redirectTo=%2Fadmin"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-burgundy-700 px-5 text-sm font-semibold text-white shadow-subtle transition hover:bg-burgundy-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Sign in as an administrator</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-p25-neutral-200 bg-surface px-4 text-sm font-semibold text-slate-blue-800 transition hover:bg-ivory-100"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Return to Property25</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
