import Link from "next/link";
import { Cable, Download, Radio, ShieldCheck } from "lucide-react";
import TechText from "@/components/TechText";
import ShinyText from "@/components/ShinyText";
import { NEXUS_DOWNLOAD_URL, NEXUS_VERSION } from "@/lib/links";
import ProductPreview from "./ProductPreview";

export default function MarketingHero() {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[0.86fr_1.14fr] lg:gap-12 lg:pb-24 lg:pt-20 xl:gap-16">
      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.035] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] text-white/60">
          <span className="size-1.5 rounded-full bg-emerald-300" />
          <ShinyText
            text="Nexus MCP · Windows desktop"
            color="#a3a3a3"
            shineColor="#ffffff"
            speed={3.2}
            delay={1.8}
          />
        </div>
        <h1 className="mx-auto mt-5 flex w-full max-w-[340px] flex-col sm:max-w-[420px] lg:mx-0 lg:max-w-none">
          <span className="sr-only">Your AI. Your PC.</span>
          <span className="block h-[84px] w-full sm:h-[100px] lg:h-[112px]">
            <TechText
              text="YOUR AI"
              fontSize={88}
              fontWeight={600}
              align="left"
              color="#ffffff"
              accentColor="#ffffff"
            />
          </span>
          <span className="-mt-4 block h-[84px] w-full sm:-mt-5 sm:h-[100px] lg:-mt-6 lg:h-[112px]">
            <TechText
              text="YOUR PC"
              fontSize={88}
              fontWeight={600}
              align="left"
              color="rgba(255, 255, 255, 0.55)"
              accentColor="#ffffff"
              sweep={false}
            />
          </span>
        </h1>
        <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/60 sm:text-base">
          Connect Claude, Cursor, or Antigravity to your Windows PC with Nexus
          MCP. Then let your AI find files, launch apps, inspect your screen,
          and run commands—right in the conversation you already use.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 min-[420px]:flex-row min-[420px]:flex-wrap lg:justify-start">
          <a
            href={NEXUS_DOWNLOAD_URL}
            download
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/[0.16] bg-white/[0.06] px-5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            <Download size={16} /> Download Nexus ({NEXUS_VERSION})
          </a>
          <Link
            href="#mcp"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.025] px-5 text-sm font-medium text-white/75 transition hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            <Cable size={16} /> Explore Nexus MCP
          </Link>
        </div>
        <p className="mt-4 text-xs leading-5 text-white/45">
          Connect once. Your Windows companion handles the work on your PC.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-5 text-[11px] text-white/45 lg:justify-start">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={13} className="text-white/65" /> Account-paired
            devices
          </span>
          <span className="inline-flex items-center gap-2">
            <Radio size={13} className="text-white/65" /> Live execution updates
          </span>
        </div>
      </div>

      <div className="relative lg:-mr-8 xl:-mr-12">
        <ProductPreview />
      </div>
    </section>
  );
}
