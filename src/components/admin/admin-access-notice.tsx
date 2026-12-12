import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldAlert } from "lucide-react";

export function AdminAccessNotice({ area }: { area: string }) {
  return (
    <main className="min-h-screen bg-background px-5 py-16 text-foreground">
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-8 shadow-card sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/15 text-warning">
          <LockKeyhole className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-accent">property25 · Admin</p>
        <h1 className="mt-2 font-display text-3xl font-bold">{area} requires an administrator session</h1>
        <p className="mt-4 leading-7 text-muted-foreground">
          Sign in with an account that has the required administrator permission to continue. Public registration cannot grant administrative access.
        </p>
        <div className="mt-6 flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-foreground">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p>Administrative changes are checked on the server and recorded in the audit log.</p>
        </div>
        <Link href="/admin/sign-in?redirectTo=%2Fadmin" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Sign in as an administrator
        </Link>
      </div>
    </main>
  );
}
