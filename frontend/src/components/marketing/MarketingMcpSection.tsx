import {
  ArrowDownRight,
  ArrowRight,
  Bot,
  Cable,
  Monitor,
  ShieldCheck,
} from "lucide-react";
import MarketingCta from "@/components/MarketingCta";
import BorderGlow from "@/components/BorderGlow";
import { SUPPORTED_CLIENTS } from "./data";

export default function MarketingMcpSection() {
  return (
    <section
      id="mcp"
      className="scroll-mt-24 border-y border-white/[0.07] bg-[#0b0b0b]"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:py-20">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
          <p className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.19em] text-white/45">
            <Cable size={13} /> The Nexus MCP connection
          </p>
          <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.055em] text-white sm:text-4xl">
            Stop relaying tasks between your AI and your PC.
          </h2>
          <p className="mt-4 text-sm leading-6 text-white/55">
            Connect Claude, Cursor, or Antigravity once. Nexus MCP gives your AI
            a secure path to your paired Windows companion—so it can do the work
            and bring the result back to the conversation.
          </p>
          <div
            className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start"
            aria-label="Supported AI clients"
          >
            {SUPPORTED_CLIENTS.map((client) => (
              <span
                key={client}
                className="rounded-full border border-white/[0.1] bg-white/[0.035] px-3 py-1.5 text-xs text-white/65"
              >
                {client}
              </span>
            ))}
          </div>
          <MarketingCta
            signedOutLabel="Connect your AI"
            signedInLabel="Open MCP connection"
            signedInHref="/mcp"
            className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          />
          <p className="mt-3 text-[11px] leading-5 text-white/40">
            Set up the connection once, then work in the AI tools you already
            use.
          </p>
        </div>

        <BorderGlow
          glowColor="0 0 88"
          colors={["#ffffff", "#a3a3a3", "#525252"]}
          backgroundColor="#080808"
          borderRadius={24}
          glowRadius={34}
          glowIntensity={0.5}
          fillOpacity={0.16}
          edgeSensitivity={28}
          className="mx-auto w-full max-w-2xl lg:max-w-none"
        >
          <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-24 size-64 rounded-full bg-white/[0.045] blur-3xl"
            />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">
                  One connection · more capable AI
                </p>
                <span className="rounded-full border border-white/[0.09] px-2.5 py-1 text-[9px] text-white/45">
                  Concept preview
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                {SUPPORTED_CLIENTS.map((client) => (
                  <div
                    key={client}
                    className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 text-center text-[10px] font-medium text-white/70 sm:text-xs"
                  >
                    <Bot size={14} className="hidden text-white/45 sm:block" />
                    {client}
                  </div>
                ))}
              </div>
              <div
                className="relative mx-auto flex h-16 w-full max-w-sm items-center justify-center"
                aria-hidden="true"
              >
                <span className="absolute inset-x-8 top-1/2 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <span className="relative flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-[#101010] text-white/70">
                  <ArrowDownRight size={15} />
                </span>
              </div>
              <div className="mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-white/[0.13] bg-white/[0.045] p-3.5 sm:p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-black">
                  <Cable size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">
                    Nexus MCP
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 text-white/45">
                    Authenticated connection to your paired device
                  </span>
                </span>
                <ArrowRight size={15} className="shrink-0 text-white/40" />
              </div>
              <div
                className="relative mx-auto flex h-14 w-full max-w-sm items-center justify-center"
                aria-hidden="true"
              >
                <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-white/25 to-transparent" />
                <span className="relative flex size-7 items-center justify-center rounded-full border border-white/[0.1] bg-[#101010] text-white/65">
                  <ArrowDownRight size={13} />
                </span>
              </div>
              <div className="mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 sm:p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/65">
                  <Monitor size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white/85">
                    Your Windows companion
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 text-white/40">
                    Runs actions on the device you paired
                  </span>
                </span>
                <ShieldCheck size={16} className="shrink-0 text-white/45" />
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-2 border-t border-white/[0.07] pt-4 text-[10px] text-white/50 lg:justify-start">
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                  Find files
                </span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                  Launch apps
                </span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                  Inspect screen
                </span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                  Run commands
                </span>
              </div>
            </div>
          </div>
        </BorderGlow>
      </div>
    </section>
  );
}
