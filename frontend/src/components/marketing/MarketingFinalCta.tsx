import BorderGlow from "@/components/BorderGlow";
import MarketingCta from "@/components/MarketingCta";
import ShinyText from "@/components/ShinyText";

export default function MarketingFinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <BorderGlow
        animated
        glowColor="0 0 92"
        colors={["#ffffff", "#737373", "#d4d4d4"]}
        backgroundColor="#0b0b0b"
        borderRadius={28}
        glowRadius={38}
        glowIntensity={0.42}
        fillOpacity={0.12}
        edgeSensitivity={28}
        className="w-full"
      >
        <div className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_85%_15%,rgba(255,255,255,0.12),transparent_42%),linear-gradient(135deg,#171717,#0b0b0b_65%)] px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-10 size-72 rounded-full border border-white/[0.06]"
          />
          <div className="relative flex flex-col items-center justify-between gap-7 text-center md:flex-row md:items-center md:text-left">
            <div className="mx-auto max-w-2xl md:mx-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/45">
                <ShinyText
                  text="Start with one device"
                  color="#737373"
                  shineColor="#ffffff"
                  speed={3.2}
                  delay={2}
                />
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.055em] text-white sm:text-4xl">
                Connect your AI to your PC.
              </h2>
              <p className="mt-3 text-sm leading-6 text-white/55">
                Set up Nexus MCP and put your first desktop task in motion.
              </p>
            </div>
            <MarketingCta
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
              signedOutLabel="Connect your AI"
            />
          </div>
        </div>
      </BorderGlow>
    </section>
  );
}
