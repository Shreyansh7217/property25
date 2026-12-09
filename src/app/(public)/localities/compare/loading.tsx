export default function LocalitiesCompareLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16 pt-6 sm:pt-8"
      aria-busy="true"
      aria-label="Loading locality comparison workspace"
    >
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="h-4 w-56 rounded bg-slate-200" />
        <div className="h-44 rounded-2xl bg-surface" />
        <div className="h-96 rounded-2xl bg-surface" />
      </div>
    </div>
  );
}
