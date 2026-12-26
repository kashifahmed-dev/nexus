import MarketingCta from "@/components/MarketingCta";
import SpotlightCard from "@/components/SpotlightCard";
import { capabilities } from "./data";

export default function MarketingCapabilities() {
  return (
    <section
      id="capabilities"
      className="scroll-mt-24 border-b border-white/[0.07] bg-white/[0.018]"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div className="mx-auto flex max-w-md flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
            <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">
              From request to result
            </p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.05em] text-white sm:text-4xl">
              Give your AI useful reach.
            </h2>
            <p className="mt-4 text-sm leading-6 text-white/50">
              With Nexus MCP connected, the AI tools you already use can work
              with your paired Windows PC.
            </p>
            <MarketingCta
              signedInLabel="Open Nexus"
              className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white/80 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              signedOutLabel="Explore Nexus"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {capabilities.map(({ icon: Icon, eyebrow, title, description }) => (
              <SpotlightCard
                key={eyebrow}
                spotlightColor="#ffffff"
                intensity={0.09}
                spotlightSize={220}
                borderGlow={0.42}
                proximity={90}
                className="rounded-2xl! bg-[#0b0b0b]! p-5! transition duration-200 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <article className="flex flex-col items-center text-center sm:items-start sm:text-left">
                  <span className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75">
                    <Icon size={18} strokeWidth={1.7} />
                  </span>
                  <p className="mt-5 text-[9px] font-medium tracking-[0.16em] text-white/35">
                    {eyebrow}
                  </p>
                  <h3 className="mt-2 text-base font-semibold tracking-tight text-white">
                    {title}
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-white/50">
                    {description}
                  </p>
                </article>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
