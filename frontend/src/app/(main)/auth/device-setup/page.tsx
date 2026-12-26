"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import DeviceSetupForm from "@/components/auth/Devices/DeviceSetupForm";
import FadeIn from "@/components/ui/FadeIn";

export default function DeviceSetupPage() {
  const router = useRouter();

  return (
    <main className="relative isolate flex min-h-[calc(100vh-64px)] w-full flex-1 flex-col items-center justify-center overflow-y-auto bg-brand-base bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.06),transparent_55%)] px-5 py-12 text-brand-glow sm:px-8">
      <FadeIn y={12} className="w-full max-w-xl">
        <div className="mb-10">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-brand-glow/45 uppercase">
            Welcome to Nexus
          </p>
          <h1 className="mt-2 font-sans text-[clamp(2rem,4vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.04em] text-brand-glow">
            Connect your first PC
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-glow/60">
            Install the Windows Companion app, enter the pairing code below, and
            set your 4-digit Sudo PIN to start controlling your machine.
          </p>
        </div>

        <Suspense>
          <DeviceSetupForm
            variant="onboarding"
            onComplete={() => router.push("/chat")}
          />
        </Suspense>
      </FadeIn>
    </main>
  );
}
