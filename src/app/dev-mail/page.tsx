import { notFound } from "next/navigation";
import { isDevMailCaptureEnabled, listCapturedAuthEmails } from "@/modules/auth/email";

export const dynamic = "force-dynamic";

export default async function DevelopmentMailPage() {
  if (!isDevMailCaptureEnabled()) notFound();
  const messages = await listCapturedAuthEmails();
  return <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6"><div className="mx-auto max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Local development only</p><h1 className="mt-2 font-display text-3xl font-bold text-foreground">Captured email inbox</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Messages are written to a private local folder for this development server. Verification and reset tokens are shown here only when local capture is explicitly enabled.</p>{messages.length ? <div className="mt-7 space-y-4">{messages.map((message) => <article key={message.id} className="rounded-xl border border-border bg-surface p-5 shadow-subtle"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-semibold text-foreground">{message.subject}</h2><p className="mt-1 text-sm text-muted-foreground">To {message.to}</p></div><time className="text-xs text-muted-foreground">{new Date(message.createdAt).toLocaleString("en-IN")}</time></div><pre className="mt-4 whitespace-pre-wrap rounded-lg border border-border bg-surface-muted/60 p-4 text-xs leading-5 text-foreground">{message.text}</pre><a href={message.actionUrl} className="mt-4 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:bg-[#1D4ED8]">Open one-time link</a></article>)}</div> : <div className="mt-7 rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">No captured email messages.</div>}</div></main>;
}
