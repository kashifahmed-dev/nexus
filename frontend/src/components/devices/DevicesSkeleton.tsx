export default function DevicesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-brand-border bg-brand-surface p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-lg bg-brand-glow/10" />
              <div className="space-y-2">
                <div className="h-4 w-32 animate-pulse rounded bg-brand-glow/10" />
                <div className="h-3 w-20 animate-pulse rounded bg-brand-glow/10" />
              </div>
            </div>
            <div className="h-6 w-16 animate-pulse rounded-full bg-brand-glow/10" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="h-12 animate-pulse rounded-lg bg-brand-glow/10" />
            <div className="h-12 animate-pulse rounded-lg bg-brand-glow/10" />
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-brand-border/40 pt-3">
            <div className="h-3 w-24 animate-pulse rounded bg-brand-glow/10" />
            <div className="h-7 w-20 animate-pulse rounded-lg bg-brand-glow/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
