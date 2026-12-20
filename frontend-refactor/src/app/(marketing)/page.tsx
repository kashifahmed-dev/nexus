import Link from "next/link";
import MarketingCta from "@/components/MarketingCta";
import ChatView from "@/components/chat/ChatView";
import {
  ArrowRight,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Cable,
  Download,
  FileSearch,
  LockKeyhole,
  Monitor,
  Radio,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Terminal,
  Unplug,
  WandSparkles,
} from "lucide-react";
import TechText from "@/components/TechText";
import DotGrid from "@/components/DotGrid";
import ShinyText from "@/components/ShinyText";
import SpotlightCard from "@/components/SpotlightCard";
import BorderGlow from "@/components/BorderGlow";
import { NEXUS_DOWNLOAD_URL, NEXUS_VERSION } from "@/lib/downloads";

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
    description: "Run the Nexus companion on the Windows PC you want to reach.",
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
    description: "Add Nexus MCP to the AI client you already use.",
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
    <div className="relative mx-auto w-full max-w-[720px]">
      <div className="h-[400px] overflow-hidden rounded-2xl border border-white/[0.13] bg-brand-base shadow-[0_36px_120px_rgba(0,0,0,0.62)] sm:h-[470px]">
        <ChatView preview />
      </div>
      <p className="mt-3 text-center text-[10px] text-white/40">
        The Nexus chat interface · sample conversation
      </p>
    </div>
  );
}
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
              <Radio size={13} className="text-white/65" /> Live execution
              updates
            </span>
          </div>
        </div>

        <div className="relative lg:-mr-8 xl:-mr-12">
          <ProductPreview />
        </div>
      </section>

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
              Connect Claude, Cursor, or Antigravity once. Nexus MCP gives your
              AI a secure path to your paired Windows companion—so it can do the
              work and bring the result back to the conversation.
            </p>
            <div
              className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start"
              aria-label="Supported AI clients"
            >
              {["Claude", "Cursor", "Antigravity"].map((client) => (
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
                  {["Claude", "Cursor", "Antigravity"].map((client) => (
                    <div
                      key={client}
                      className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 text-center text-[10px] font-medium text-white/70 sm:text-xs"
                    >
                      <Bot
                        size={14}
                        className="hidden text-white/45 sm:block"
                      />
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
              {capabilities.map(
                ({ icon: Icon, eyebrow, title, description }) => (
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
                ),
              )}
            </div>
          </div>
        </div>
      </section>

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
              <br className="hidden sm:block" /> Let your AI handle the
              busywork.
            </h2>
          </div>
          <p className="mx-auto max-w-sm text-sm leading-6 text-white/50 lg:mx-0">
            Connect Nexus MCP, then ask your AI to take action on a paired
            Windows companion.
          </p>
        </div>
        <div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {setupSteps.map(
            ({ number, title, description, icon: Icon }, index) => (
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
            ),
          )}
        </div>
      </section>

      <section
        id="security"
        className="scroll-mt-24 border-y border-white/[0.07] bg-[#0b0b0b]"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-20 lg:py-20">
          <div className="mx-auto flex max-w-lg flex-col items-center text-center lg:mx-0 lg:items-start lg:text-left">
            <p className="text-[10px] font-medium uppercase tracking-[0.19em] text-white/40">
              Control stays in your hands
            </p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.05em] text-white sm:text-4xl">
              A direct connection to your PC, with clear controls.
            </h2>
            <p className="mt-4 text-sm leading-6 text-white/50">
              Pair devices to your account, protect access with a device PIN,
              and lock a companion when you want to pause remote actions.
            </p>
            <MarketingCta
              signedInLabel="Open dashboard"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.12] px-4 text-sm font-medium text-white/80 transition hover:border-white/25 hover:bg-white/[0.04] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
              signedOutLabel="Set up Nexus"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SpotlightCard
              spotlightColor="#ffffff"
              intensity={0.08}
              spotlightSize={220}
              borderGlow={0.38}
              proximity={80}
              className="rounded-2xl! bg-[#101010]! p-5!"
            >
              <div className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75">
                <LockKeyhole size={17} />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                Pair and protect
              </h3>
              <p className="mt-2 text-xs leading-5 text-white/50">
                Connect a companion to your account and set a PIN for device
                access.
              </p>
            </SpotlightCard>
            <SpotlightCard
              spotlightColor="#ffffff"
              intensity={0.08}
              spotlightSize={220}
              borderGlow={0.38}
              proximity={80}
              className="rounded-2xl! bg-[#101010]! p-5!"
            >
              <div className="flex size-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75">
                <Unplug size={17} />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-white">
                Lock when you choose
              </h3>
              <p className="mt-2 text-xs leading-5 text-white/50">
                Use device controls to lock or unlock a paired companion from
                your account.
              </p>
            </SpotlightCard>
            <SpotlightCard
              spotlightColor="#ffffff"
              intensity={0.08}
              spotlightSize={260}
              borderGlow={0.38}
              proximity={80}
              className="rounded-2xl! bg-[#101010]! p-5! sm:col-span-2"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-white/75">
                  <Sparkles size={17} />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    See the work as it happens
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-white/50">
                    Live execution steps and results stay attached to the chat
                    that started them.
                  </p>
                </div>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>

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

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-7 text-center text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <Link
            href="#top"
            className="inline-flex items-center gap-2 font-shoulders text-sm font-bold tracking-[0.16em] text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="flex size-6 items-center justify-center rounded-md bg-white text-[11px] text-black">
              N
            </span>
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
              href="https://gitlab.com/kashif-group4762244/nexus"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              GitLab <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
        <p className="pb-4 text-center text-[10px] text-white/25">
          Designed with ChatGPT using Nexus MCP.
        </p>
      </footer>
    </main>
  );
}
