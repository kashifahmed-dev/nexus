import Image from "next/image";
import Link from "next/link";
import MarketingCta from "@/components/MarketingCta";
import nexusLogo from "@/assets/nexus_main_logo.png";
import {
  ArrowRight,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Cable,
  Check,
  ChevronRight,
  Command,
  Eye,
  FileSearch,
  LockKeyhole,
  Monitor,
  MousePointer2,
  Radio,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Terminal,
  Unplug,
  WandSparkles,
} from "lucide-react";

const capabilities = [
  {
    icon: Terminal,
    eyebrow: "01 / EXECUTE",
    title: "Get things done from chat.",
    description:
      "Ask Nexus to run a PowerShell command or open a desktop app on your paired Windows PC. Follow the execution as it happens.",
  },
  {
    icon: FileSearch,
    eyebrow: "02 / FIND",
    title: "Find what you need.",
    description:
      "Search for files, folders, or installed apps by name, then move straight from a result to the next step.",
  },
  {
    icon: ScanEye,
    eyebrow: "03 / UNDERSTAND",
    title: "Bring your screen into context.",
    description:
      "Capture a screenshot or ask for system details, so your assistant can work with what is actually on your PC.",
  },
];

const setupSteps = [
  {
    number: "01",
    title: "Install the companion",
    description:
      "Run the Nexus companion on the Windows PC you want to reach.",
    icon: Monitor,
  },
  {
    number: "02",
    title: "Pair your device",
    description:
      "Sign in, pair the companion to your account, and choose a device PIN.",
    icon: LockKeyhole,
  },
  {
    number: "03",
    title: "Connect your AI",
    description:
      "Add Nexus MCP to the AI client you already use.",
    icon: Cable,
  },
  {
    number: "04",
    title: "Ask. Watch. Done.",
    description:
      "Give your AI a task and follow its actions and results in the same conversation.",
    icon: WandSparkles,
  },
];

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[610px]">
      <div aria-hidden="true" className="absolute -inset-8 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.12),transparent_68%)] blur-2xl" />
      <div className="relative overflow-hidden rounded-[22px] border border-white/[0.13] bg-[#0b0b0b] shadow-[0_36px_120px_rgba(0,0,0,0.62)]">
        <div className="flex h-11 items-center justify-between border-b border-white/[0.08] bg-[#101010] px-4">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="size-2 rounded-full bg-white/20" />
            <span className="size-2 rounded-full bg-white/20" />
            <span className="size-2 rounded-full bg-white/20" />
          </div>
          <span className="font-mono text-[10px] tracking-wide text-white/35">NEXUS MCP / SAMPLE</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-1 text-[9px] font-medium uppercase tracking-wider text-white/55">
            <span className="size-1.5 rounded-full bg-emerald-300" /> Preview
          </span>
        </div>

        <div className="grid min-h-[345px] grid-cols-[54px_1fr] sm:min-h-[380px] sm:grid-cols-[164px_1fr]">
          <aside className="flex flex-col border-r border-white/[0.07] bg-[#090909] p-2.5 sm:p-3">
            <div className="mb-5 hidden items-center gap-2.5 px-1 sm:flex">
              <Image src={nexusLogo} alt="Nexus" width={28} height={28} className="size-7 object-contain" />
              <span className="text-[11px] font-semibold tracking-[0.16em] text-white/75">NEXUS</span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.06] px-2 py-2 text-[10px] text-white/80 sm:justify-start">
                <Command size={14} /><span className="hidden sm:inline">New chat</span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-[10px] text-white/40 sm:justify-start">
                <Monitor size={14} /><span className="hidden sm:inline">Devices</span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-[10px] text-white/40 sm:justify-start">
                <Eye size={14} /><span className="hidden sm:inline">Screenshots</span>
              </div>
            </div>
            <div className="mt-auto hidden rounded-lg border border-white/[0.07] bg-white/[0.025] p-2.5 sm:block">
              <p className="text-[9px] uppercase tracking-[0.13em] text-white/35">Selected device</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-md bg-white/[0.07] text-white/55"><Monitor size={12} /></span>
                <span className="text-[10px] text-white/70">Windows PC</span>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-3 sm:px-5">
              <div>
                <p className="text-[11px] font-medium text-white/85">AI conversation</p>
                <p className="mt-0.5 text-[9px] text-white/35">Sample MCP workflow · illustrative</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] px-2 py-1 text-[9px] text-white/40"><Radio size={10} /> Device preview</span>
            </div>

            <div className="flex flex-1 flex-col justify-center gap-4 px-3 py-5 sm:gap-5 sm:px-6 sm:py-7">
              <div className="flex items-start justify-end gap-2">
                <div className="max-w-[86%] rounded-2xl rounded-tr-md border border-white/[0.08] bg-white/[0.055] px-3 py-2.5 text-[11px] leading-5 text-white/80 sm:px-4">
                  Open Notepad on my Windows PC.
                </div>
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-[9px] text-white/45">Y</span>
              </div>

              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] font-bold text-black">N</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-white/85">I’ll open Notepad on your paired device.</p>
                  <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.09] bg-[#080808]">
                    <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-2">
                      <span className="flex items-center gap-2 text-[10px] text-white/65"><Terminal size={12} /> Launch app</span>
                      <span className="inline-flex items-center gap-1.5 text-[9px] text-emerald-200/80"><Check size={11} /> Complete</span>
                    </div>
                    <div className="flex items-center gap-2.5 px-3 py-2.5">
                      <span className="flex size-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.035] text-white/55"><Command size={13} /></span>
                      <div>
                        <p className="text-[10px] text-white/65">Notepad</p>
                        <p className="mt-0.5 font-mono text-[9px] text-white/35">Windows desktop action</p>
                      </div>
                      <ChevronRight size={13} className="ml-auto text-white/25" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="ml-8 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 sm:ml-8">
                <span className="flex size-6 items-center justify-center rounded-lg bg-white/[0.06] text-white/45"><MousePointer2 size={12} /></span>
                <span className="text-[9px] text-white/40">Execution details stay with the conversation.</span>
              </div>
            </div>

            <div className="px-3 pb-3 sm:px-5 sm:pb-4">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.1] bg-white/[0.025] px-3 py-2.5">
                <span className="text-[10px] text-white/30">Ask your paired PC to do something…</span>
                <span className="flex size-6 items-center justify-center rounded-lg bg-white text-black"><ArrowUpRight size={13} /></span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="relative mt-3 text-center text-[10px] text-white/35">Illustrative preview · sample conversation, not a live device</p>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main id="top" className="relative isolate min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#080808] text-white selection:bg-white selection:text-black">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.09),transparent_62%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[780px] opacity-[0.18] [background-image:linear-gradient(rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.055)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[0.86fr_1.14fr] lg:gap-12 lg:pb-24 lg:pt-20 xl:gap-16">
        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.035] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] text-white/60">
            <span className="size-1.5 rounded-full bg-emerald-300" /> Nexus MCP · Windows desktop
          </div>
          <h1 className="mt-6 max-w-[10ch] text-[clamp(3.5rem,6.6vw,5.5rem)] font-semibold leading-[0.96] tracking-[-0.075em] text-white">
            Your AI.<br />
            <span className="text-white/55">Your PC.</span>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/60 sm:text-base">
            Connect Claude, Cursor, or Antigravity to your Windows PC with Nexus MCP. Then let your AI find files, launch apps, inspect your screen, and run commands—right in the conversation you already use.
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
            <MarketingCta signedOutLabel="Connect your AI" signedInLabel="Open MCP" signedInHref="/mcp" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black shadow-[0_8px_34px_rgba(255,255,255,0.1)] transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white" />
            <Link href="#mcp" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.025] px-5 text-sm font-medium text-white/75 transition hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white">
              <Cable size={16} /> Explore Nexus MCP
            </Link>
          </div>
          <p className="mt-4 text-xs leading-5 text-white/45">Connect once. Your Windows companion handles the work on your PC.</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-5 text-[11px] text-white/45">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={13} className="text-white/65" /> Account-paired devices</span>
            <span className="inline-flex items-center gap-2"><Radio size={13} className="text-white/65" /> Live execution updates</span>
          </div>
        </div>

        <div className="relative lg:-mr-8 xl:-mr-12">
          <ProductPreview />
        </div>
      </section>

      <section id="mcp" className="scroll-mt-24 border-y border-white/[0.07] bg-[#0b0b0b]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:py-20">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.19em] text-white/45"><Cable size={13} /> The Nexus MCP connection</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.055em] text-white sm:text-4xl">Stop relaying tasks between your AI and your PC.</h2>
            <p className="mt-4 text-sm leading-6 text-white/55">Connect Claude, Cursor, or Antigravity once. Nexus MCP gives your AI a secure path to your paired Windows companion—so it can do the work and bring the result back to the conversation.</p>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Supported AI clients">
              {["Claude", "Cursor", "Antigravity"].map((client) => <span key={client} className="rounded-full border border-white/[0.1] bg-white/[0.035] px-3 py-1.5 text-xs text-white/65">{client}</span>)}
            </div>
            <MarketingCta signedOutLabel="Connect your AI" signedInLabel="Open MCP connection" signedInHref="/mcp" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white" />
            <p className="mt-3 text-[11px] leading-5 text-white/40">Set up the connection once, then work in the AI tools you already use.</p>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080808] p-5 sm:p-7">
            <div aria-hidden="true" className="absolute -right-12 -top-24 size-64 rounded-full bg-white/[0.045] blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">One connection · more capable AI</p>
                <span className="rounded-full border border-white/[0.09] px-2.5 py-1 text-[9px] text-white/45">Concept preview</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                {["Claude", "Cursor", "Antigravity"].map((client) => (
                  <div key={client} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 text-center text-[10px] font-medium text-white/70 sm:text-xs"><Bot size={14} className="hidden text-white/45 sm:block" />{client}</div>
                ))}
              </div>
              <div className="relative mx-auto flex h-16 w-full max-w-sm items-center justify-center" aria-hidden="true">
                <span className="absolute inset-x-8 top-1/2 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <span className="relative flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-[#101010] text-white/70"><ArrowDownRight size={15} /></span>
              </div>
              <div className="mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-white/[0.13] bg-white/[0.045] p-3.5 sm:p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-black"><Cable size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">Nexus MCP</span><span className="mt-1 block text-[10px] leading-4 text-white/45">Authenticated connection to your paired device</span></span>
                <ArrowRight size={15} className="shrink-0 text-white/40" />
              </div>
              <div className="relative mx-auto flex h-14 w-full max-w-sm items-center justify-center" aria-hidden="true">
                <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-white/25 to-transparent" />
                <span className="relative flex size-7 items-center justify-center rounded-full border border-white/[0.1] bg-[#101010] text-white/65"><ArrowDownRight size={13} /></span>
              </div>
              <div className="mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 sm:p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/65"><Monitor size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white/85">Your Windows companion</span><span className="mt-1 block text-[10px] leading-4 text-white/40">Runs actions on the device you paired</span></span>
                <ShieldCheck size={16} className="shrink-0 text-white/45" />
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4 text-[10px] text-white/50">
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">Find files</span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">Launch apps</span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">Inspect screen</span>
                <span className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">Run commands</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="capabilities" className="scroll-mt-24 border-b border-white/[0.07] bg-white/[0.018]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
            <div className="max-w-md">
              <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">From request to result</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.05em] text-white sm:text-4xl">Give your AI useful reach.</h2>
              <p className="mt-4 text-sm leading-6 text-white/50">With Nexus MCP connected, the AI tools you already use can work with your paired Windows PC.</p>
              <MarketingCta signedInLabel="Open Nexus" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white/80 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white" signedOutLabel="Explore Nexus" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {capabilities.map(({ icon: Icon, eyebrow, title, description }) => (
                <article key={eyebrow} className="rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.16] motion-reduce:transform-none motion-reduce:transition-none">
                  <span className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75"><Icon size={18} strokeWidth={1.7} /></span>
                  <p className="mt-5 text-[9px] font-medium tracking-[0.16em] text-white/35">{eyebrow}</p>
                  <h3 className="mt-2 text-base font-semibold tracking-tight text-white">{title}</h3>
                  <p className="mt-2 text-xs leading-5 text-white/50">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">A one-time setup in four steps</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-white sm:text-4xl">Pair your PC once.<br className="hidden sm:block" /> Let your AI handle the busywork.</h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-white/50">Connect Nexus MCP, then ask your AI to take action on a paired Windows companion.</p>
        </div>
        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {setupSteps.map(({ number, title, description, icon: Icon }, index) => (
            <article key={number} className="relative rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-wider text-white/35">{number}</span>
                <span className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.035] text-white/70"><Icon size={17} strokeWidth={1.7} /></span>
              </div>
              <h3 className="mt-7 text-base font-semibold text-white">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-white/50">{description}</p>
              {index < setupSteps.length - 1 && <ArrowDownRight aria-hidden="true" size={16} className="absolute -right-2.5 top-1/2 z-10 hidden text-white/25 md:block" />}
            </article>
          ))}
        </div>
      </section>

      <section id="security" className="scroll-mt-24 border-y border-white/[0.07] bg-[#0b0b0b]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-20 lg:py-20">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">Control stays in your hands</p>
            <h2 className="mt-4 max-w-lg text-3xl font-semibold leading-tight tracking-[-0.05em] text-white sm:text-4xl">A direct connection to your PC, with clear controls.</h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/50">Pair devices to your account, protect access with a device PIN, and lock a companion when you want to pause remote actions.</p>
            <MarketingCta signedInLabel="Open dashboard" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.12] px-4 text-sm font-medium text-white/80 transition hover:border-white/25 hover:bg-white/[0.04] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white" signedOutLabel="Set up Nexus" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
              <div className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75"><LockKeyhole size={17} /></div>
              <h3 className="mt-4 text-sm font-semibold text-white">Pair and protect</h3>
              <p className="mt-2 text-xs leading-5 text-white/50">Connect a companion to your account and set a PIN for device access.</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
              <div className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75"><Unplug size={17} /></div>
              <h3 className="mt-4 text-sm font-semibold text-white">Lock when you choose</h3>
              <p className="mt-2 text-xs leading-5 text-white/50">Use device controls to lock or unlock a paired companion from your account.</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:col-span-2">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75"><Sparkles size={17} /></span>
                <div>
                  <h3 className="text-sm font-semibold text-white">See the work as it happens</h3>
                  <p className="mt-1 text-xs leading-5 text-white/50">Live execution steps and results stay attached to the chat that started them.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="relative overflow-hidden rounded-[28px] border border-white/[0.12] bg-[radial-gradient(ellipse_at_85%_15%,rgba(255,255,255,0.12),transparent_42%),linear-gradient(135deg,#171717,#0b0b0b_65%)] px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div aria-hidden="true" className="absolute -bottom-28 -right-10 size-72 rounded-full border border-white/[0.06]" />
          <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/45">Start with one device</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.055em] text-white sm:text-4xl">Connect your AI to your PC.</h2>
              <p className="mt-3 text-sm leading-6 text-white/55">Set up Nexus MCP and put your first desktop task in motion.</p>
            </div>
            <MarketingCta className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white" signedOutLabel="Connect your AI" />
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-7 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link href="#top" className="inline-flex items-center gap-2 self-start font-shoulders text-sm font-bold tracking-[0.16em] text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"><span className="flex size-6 items-center justify-center rounded-md bg-white text-[11px] text-black">N</span>NEXUS</Link>
          <p>AI control for your Windows desktop.</p>
          <div className="flex items-center gap-5">
            <Link href="/auth/login" className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Sign in</Link>
            <a href="https://github.com/Kashif-Coder404/nexus-v2" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">GitHub <ArrowUpRight size={12} /></a>
          </div>
        </div>
      </footer>
    </main>
  );
}
