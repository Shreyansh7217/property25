export default function BrokerUpcomingFeaturesLoading() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading upcoming broker features"
    >
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <div className="h-3 w-48 animate-pulse rounded bg-warm" />
        <div className="mt-3 h-7 w-72 animate-pulse rounded bg-warm" />
        <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-warm" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-48 animate-pulse rounded-2xl border border-border bg-surface p-5 shadow-subtle"
          />
        ))}
      </div>
    </div>
  );
}
