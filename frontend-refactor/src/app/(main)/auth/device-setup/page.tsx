"use client";
import DeviceSetupForm from "@/components/auth/Devices/DeviceSetupForm";
import { useRouter } from "next/navigation";
import { Suspense } from "react";

export default function DeviceSetupPage() {
  const router = useRouter();
  return (
    <div className="relative isolate flex min-h-[calc(100vh-80px)] w-full flex-1 flex-col items-center justify-center overflow-hidden bg-[#050505] bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.075),transparent_52%)] p-4 text-[#f5f5f5] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] before:bg-[size:42px_42px] before:[mask-image:linear-gradient(to_bottom,black,transparent_85%)] before:content-['']">
      <div className="relative w-full max-w-105 rounded-[20px] border border-[#303030] bg-[linear-gradient(145deg,#141414_0%,#090909_72%)] p-[1.35rem] shadow-[0_28px_90px_rgba(0,0,0,0.7),0_1px_0_rgba(255,255,255,0.07)_inset] sm:rounded-3xl sm:p-8">
        <h1 className="mb-7 text-center font-sans text-[clamp(1.7rem,4vw,2rem)] font-bold tracking-[-0.045em] text-[#fafafa]">
          Device Setup
        </h1>
        <Suspense>
          <DeviceSetupForm onComplete={() => router.push("/chat")} />
        </Suspense>
      </div>
    </div>
  );
}
