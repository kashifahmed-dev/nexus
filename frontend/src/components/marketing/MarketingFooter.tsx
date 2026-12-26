import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import nexusLogoSrc from "@/assets/nexus_main_logo.ico";
import { GithubUrl } from "@/lib/links";

export default function MarketingFooter() {
  return (
    <footer className="border-t border-white/[0.07]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-7 text-center text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
        <Link
          href="#top"
          className="inline-flex items-center gap-2 font-shoulders text-lg font-bold tracking-[0.16em] text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <Image src={nexusLogoSrc} alt="Nexus LOGO" />
          NEXUS
        </Link>
        <p>AI control for your Windows desktop.</p>
        <div className="flex items-center gap-5">
          <Link
            href="/auth/login"
            className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Sign in
          </Link>
          <a
            href={GithubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            GitHub <ArrowUpRight size={12} />
          </a>
        </div>
      </div>
      <p className="pb-4 text-center text-[10px] text-white/25">
        Designed with ChatGPT using Nexus MCP.
      </p>
    </footer>
  );
}
