import { ArrowRight } from "lucide-react";
import SpotlightCard from "@/components/SpotlightCard";
import { setupSteps } from "./data";

export default function MarketingHowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="flex flex-col items-center justify-between gap-5 text-center lg:flex-row lg:items-end lg:text-left">
        <div className="mx-auto max-w-xl lg:mx-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">
            A one-time setup in four steps
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-white sm:text-4xl">
            Pair your PC once.
            <br className="hidden sm:block" /> Let your AI handle the busywork.
          </h2>
        </div>
        <p className="mx-auto max-w-sm text-sm leading-6 text-white/50 lg:mx-0">
          Connect Nexus MCP, then ask your AI to take action on a paired Windows
          companion.
        </p>
      </div>
      <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {setupSteps.map(({ number, title, description, icon: Icon }, index) => (
          <div key={number} className="relative">
            <SpotlightCard
              spotlightColor="#ffffff"
              intensity={0.08}
              spotlightSize={220}
              borderGlow={0.38}
              proximity={80}
              className="h-full rounded-2xl! bg-[#0d0d0d]! p-5! sm:p-6!"
            >
              <article>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-wider text-white/35">
                    {number}
                  </span>
                  <span className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.035] text-white/70">
                    <Icon size={17} strokeWidth={1.7} />
                  </span>
                </div>
                <h3 className="mt-7 text-base font-semibold text-white">
                  {title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-white/50">
                  {description}
                </p>
              </article>
            </SpotlightCard>
            {index < setupSteps.length - 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-[-8px] top-1/2 z-10 hidden size-6 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.12] bg-[#080808] text-white/55 lg:flex"
              >
                <ArrowRight size={12} />
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
