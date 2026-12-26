import { LockKeyhole, Sparkles, Unplug } from "lucide-react";
import MarketingCta from "@/components/MarketingCta";
import SpotlightCard from "@/components/SpotlightCard";

export default function MarketingSecurity() {
  return (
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
            Pair devices to your account, protect access with a device PIN, and
            lock a companion when you want to pause remote actions.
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
              Use device controls to lock or unlock a paired companion from your
              account.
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
  );
}
