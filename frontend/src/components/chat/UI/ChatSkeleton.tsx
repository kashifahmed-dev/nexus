"use client";

export default function ChatSkeleton() {
  return (
    <main
      aria-label="Loading chat"
      aria-busy="true"
      className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-brand-base"
    >
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-7">
          {/* User message skeleton */}
          <div className="flex w-full justify-end">
            <div className="flex w-[62%] max-w-sm flex-col items-end gap-2">
              <div className="h-11 w-full animate-pulse rounded-2xl rounded-br-md border border-brand-glow/[0.06] bg-brand-card" />
              <div className="h-2.5 w-10 animate-pulse rounded bg-brand-glow/[0.05]" />
            </div>
          </div>

          {/* Assistant message + activity skeleton */}
          <div className="flex w-full max-w-4xl flex-col gap-4">
            <div className="mx-3 space-y-3 py-1">
              <div className="flex items-center gap-2 border-b border-brand-glow/[0.06] pb-2.5">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-glow/20" />
                <div className="h-3 w-20 animate-pulse rounded bg-brand-glow/[0.07]" />
                <div className="h-2.5 w-12 animate-pulse rounded bg-brand-glow/[0.05]" />
              </div>

              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="flex items-center gap-2.5">
                  <div className="h-7 w-7 shrink-0 animate-pulse rounded-lg border border-brand-border/35 bg-brand-card/70" />
                  <div className="flex-1 space-y-1.5">
                    <div
                      className={`h-3 animate-pulse rounded bg-brand-glow/[0.07] ${
                        index === 0 ? "w-52 max-w-[70%]" : "w-40 max-w-[55%]"
                      }`}
                    />
                    <div className="h-2.5 w-16 animate-pulse rounded bg-brand-glow/[0.045]" />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 h-8 w-8 shrink-0 animate-pulse rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.05]" />
              <div className="min-w-0 flex-1 space-y-2.5 pt-1">
                <div className="h-2.5 w-14 animate-pulse rounded bg-brand-glow/[0.07]" />
                <div className="h-3.5 w-[92%] animate-pulse rounded bg-brand-glow/[0.06]" />
                <div className="h-3.5 w-[78%] animate-pulse rounded bg-brand-glow/[0.055]" />
                <div className="h-3.5 w-[55%] animate-pulse rounded bg-brand-glow/[0.045]" />
              </div>
            </div>
          </div>

          {/* Second user message skeleton */}
          <div className="flex w-full justify-end">
            <div className="flex w-[48%] max-w-xs flex-col items-end gap-2">
              <div className="h-10 w-full animate-pulse rounded-2xl rounded-br-md border border-brand-glow/[0.06] bg-brand-card" />
            </div>
          </div>

          {/* Second assistant reply skeleton */}
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 h-8 w-8 shrink-0 animate-pulse rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.05]" />
            <div className="min-w-0 flex-1 space-y-2.5 pt-1">
              <div className="h-2.5 w-14 animate-pulse rounded bg-brand-glow/[0.07]" />
              <div className="h-3.5 w-[85%] animate-pulse rounded bg-brand-glow/[0.06]" />
              <div className="h-3.5 w-[64%] animate-pulse rounded bg-brand-glow/[0.05]" />
            </div>
          </div>
        </div>
      </div>

      {/* Input box skeleton */}
      <div className="px-4 pb-5 pt-2 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="h-[58px] w-full animate-pulse rounded-2xl border border-brand-border/40 bg-brand-surface/80" />
        </div>
      </div>
    </main>
  );
}
