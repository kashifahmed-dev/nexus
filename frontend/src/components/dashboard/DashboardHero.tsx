"use client";

import Link from "next/link";
import { MessageSquare, Plus, Sparkles } from "lucide-react";
import ShinyText from "@/components/ShinyText";

interface DashboardHeroProps {
  greetingName: string;
  onPairDevice: () => void;
}

export default function DashboardHero({
  greetingName,
  onPairDevice,
}: DashboardHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-brand-glow/[0.09] bg-brand-card p-6 sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute -right-16 -top-28 size-72 rounded-full border border-brand-glow/[0.05]" />
      <div className="pointer-events-none absolute -right-2 -top-16 size-44 rounded-full border border-brand-glow/[0.06]" />
      <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-glow/10 bg-brand-base/20 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/55">
            <Sparkles size={12} />
            <ShinyText
              text="Nexus control center"
              color="rgba(255,255,255,0.55)"
              shineColor="#ffffff"
              speed={3.6}
              delay={2.4}
            />
          </div>
          <p className="text-sm text-brand-glow/45">
            Your workspace, at a glance
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-brand-glow sm:text-4xl">
            Welcome back, {greetingName}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-brand-glow/50">
            Your devices and AI sessions are all in one place. Pick up where you
            left off or start something new.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPairDevice}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-glow px-4 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85"
          >
            <Plus size={15} /> Pair a device
          </button>
          <Link
            href="/chat"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-glow/10 bg-brand-glow/[0.04] px-4 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow"
          >
            <MessageSquare size={14} /> New chat
          </Link>
        </div>
      </div>
    </section>
  );
}
