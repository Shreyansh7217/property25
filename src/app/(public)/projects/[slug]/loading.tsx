export default function ProjectDetailLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16 pt-6 sm:pt-8"
      aria-busy="true"
      aria-label="Loading project details"
    >
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="h-4 w-64 rounded bg-slate-200" />
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row">
            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="h-6 w-36 rounded-full bg-slate-200" />
                <div className="h-6 w-28 rounded-full bg-slate-200" />
              </div>
              <div className="h-9 w-80 max-w-full rounded bg-slate-200" />
              <div className="h-4 w-60 rounded bg-slate-200" />
            </div>
            <div className="h-24 w-64 rounded-xl bg-slate-200" />
          </div>
        </div>
        <div className="aspect-[21/9] w-full rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="h-64 rounded-2xl bg-surface" />
            <div className="h-72 rounded-2xl bg-surface" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-[460px] rounded-2xl bg-surface" />
          </div>
        </div>
      </div>
    </div>
  );
}
