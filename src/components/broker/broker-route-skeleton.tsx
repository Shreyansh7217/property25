export function BrokerRouteSkeleton({
  variant = "list",
  label = "Loading broker workspace",
}: {
  variant?: "settings" | "list" | "form" | "detail";
  label?: string;
}) {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label={label}
    >
      {/* Unified Header Skeleton */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="h-3 w-44 animate-pulse rounded bg-warm motion-reduce:animate-none" />
        <div className="mt-3 h-7 w-64 animate-pulse rounded bg-warm motion-reduce:animate-none" />
        <div className="mt-2 h-4 w-full max-w-lg animate-pulse rounded bg-warm motion-reduce:animate-none" />
      </div>

      {variant === "settings" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-12 animate-pulse rounded-xl border border-border bg-surface motion-reduce:animate-none"
              />
            ))}
          </div>
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle">
            <div className="h-5 w-48 animate-pulse rounded bg-warm motion-reduce:animate-none" />
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl border border-border bg-warm/45 motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>
      ) : variant === "form" ? (
        <div className="space-y-5">
          {Array.from({ length: 2 }).map((_, sectionIdx) => (
            <div
              key={sectionIdx}
              className="rounded-2xl border border-border bg-surface p-6 shadow-subtle"
            >
              <div className="h-5 w-52 animate-pulse rounded bg-warm motion-reduce:animate-none" />
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-11 animate-pulse rounded-lg bg-warm/60 motion-reduce:animate-none"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : variant === "detail" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="h-56 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none" />
            <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none" />
          </div>
          <div className="space-y-4 lg:col-span-4">
            <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none" />
            <div className="h-44 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none" />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="h-14 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none" />
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-border bg-surface shadow-subtle motion-reduce:animate-none"
            />
          ))}
        </div>
      )}
    </div>
  );
}
