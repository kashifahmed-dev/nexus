"use client";

export default function ImagesSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading screenshots"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-brand-border/40 bg-brand-surface"
        >
          <div className="h-48 animate-pulse bg-brand-glow/[0.05]" />
          <div className="flex items-center justify-between gap-3 border-t border-brand-border/30 px-3 py-2.5">
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-2/3 animate-pulse rounded bg-brand-glow/[0.07]" />
              <div className="h-2.5 w-1/3 animate-pulse rounded bg-brand-glow/[0.05]" />
            </div>
            <div className="h-7 w-7 animate-pulse rounded-lg bg-brand-glow/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
}
