import { PropertyInventorySkeleton } from "@/components/broker/broker-property-primitives";

export default function BrokerPropertiesLoading() {
  return (
    <div className="space-y-5">
      <div className="h-24 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <div className="h-6 w-48 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-border bg-surface p-4">
            <div className="h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="mt-3 h-7 w-14 rounded bg-surface-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <PropertyInventorySkeleton rows={6} />
    </div>
  );
}
