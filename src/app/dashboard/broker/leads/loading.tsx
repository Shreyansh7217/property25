import { LeadTableSkeleton } from "@/components/broker/broker-crm-primitives";

export default function BrokerLeadsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading broker lead CRM">
      <div className="h-28 rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <div className="h-3 w-40 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-3 h-7 w-72 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-2 h-3.5 w-96 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <div
            key={card}
            className="h-24 rounded-2xl border border-border bg-surface p-4 shadow-subtle"
          >
            <div className="h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="mt-3 h-7 w-14 rounded bg-surface-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <LeadTableSkeleton rows={7} />
    </div>
  );
}
