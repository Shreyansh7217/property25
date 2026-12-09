export default function CompareLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16 pt-6 sm:pt-8"
      aria-busy="true"
      aria-label="Loading property comparison workspace"
    >
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="h-4 w-56 rounded bg-slate-200" />
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div className="space-y-2.5">
              <div className="h-5 w-40 rounded-full bg-slate-200" />
              <div className="h-8 w-64 rounded bg-slate-200" />
              <div className="h-4 w-80 max-w-full rounded bg-slate-200" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-28 rounded-lg bg-slate-200" />
              <div className="h-9 w-32 rounded-lg bg-slate-200" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-64 rounded-2xl bg-surface" />
          <div className="h-64 rounded-2xl bg-surface" />
          <div className="h-64 rounded-2xl bg-surface" />
        </div>

        <div className="h-96 rounded-2xl bg-surface" />
      </div>
    </div>
  );
}
