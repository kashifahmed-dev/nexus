import DotGrid from "@/components/DotGrid";
import MarketingHero from "@/components/marketing/MarketingHero";
import MarketingMcpSection from "@/components/marketing/MarketingMcpSection";
import MarketingCapabilities from "@/components/marketing/MarketingCapabilities";
import MarketingHowItWorks from "@/components/marketing/MarketingHowItWorks";
import MarketingSecurity from "@/components/marketing/MarketingSecurity";
import MarketingFinalCta from "@/components/marketing/MarketingFinalCta";
import MarketingFooter from "@/components/marketing/MarketingFooter";

export default function LandingPage() {
  return (
    <main
      id="top"
      className="relative isolate min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#080808] text-white selection:bg-white selection:text-black"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.09),transparent_62%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[780px] [mask-image:linear-gradient(to_bottom,black_55%,transparent_96%)]"
      >
        <DotGrid
          dotSize={2}
          gap={30}
          baseColor="#2e2e2e"
          activeColor="#ffffff"
          proximity={150}
          strength={0.65}
          glow={0.3}
          fade={0.7}
          opacity={0.55}
          intro={false}
          clickShock={false}
        />
      </div>

      <MarketingHero />
      <MarketingMcpSection />
      <MarketingCapabilities />
      <MarketingHowItWorks />
      <MarketingSecurity />
      <MarketingFinalCta />
      <MarketingFooter />
    </main>
  );
}
