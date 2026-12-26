export default function DeviceSettingsSkeleton() {
  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-6 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-10">
        <div className="h-4 w-28 animate-pulse rounded bg-brand-glow/10" />

        {/* Hero Card */}
        <div className="rounded-2xl border border-brand-border/50 bg-brand-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 animate-pulse rounded-2xl bg-brand-glow/10" />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-40 animate-pulse rounded bg-brand-glow/10" />
                  <div className="h-5 w-16 animate-pulse rounded-full bg-brand-glow/10" />
                </div>
                <div className="h-3 w-48 animate-pulse rounded bg-brand-glow/10" />
              </div>
            </div>
            <div className="h-9 w-32 animate-pulse rounded-xl bg-brand-glow/10" />
          </div>
        </div>

        {/* Two-column Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5 space-y-4"
            >
              <div className="h-4 w-28 animate-pulse rounded bg-brand-glow/10" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-brand-glow/10" />
              <div className="flex justify-end">
                <div className="h-8 w-24 animate-pulse rounded-xl bg-brand-glow/10" />
              </div>
            </div>
          ))}
        </div>

        {/* Connection Details */}
        <div className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5 space-y-4">
          <div className="h-4 w-48 animate-pulse rounded bg-brand-glow/10" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl bg-brand-glow/10"
              />
            ))}
          </div>
        </div>

        {/* Tool Permissions */}
        <div className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-52 animate-pulse rounded bg-brand-glow/10" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-brand-glow/10" />
          </div>
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 w-full animate-pulse rounded-xl bg-brand-glow/10"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
