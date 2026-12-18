"use client";
import DeviceSetupForm from "@/components/auth/Devices/DeviceSetupForm";
import { useRouter } from "next/navigation";
import { Suspense } from "react";

export default function DeviceSetupPage() {
  const router = useRouter();
  return (
    <div className="device-setup-page flex-1 w-full min-h-[calc(100vh-80px)] flex flex-col items-center justify-center p-4">
      <div className="device-setup-panel w-full max-w-105 bg-linear-to-b from-brand-base to-brand-border border-2 border-purple-400/50 rounded-3xl p-6 md:p-8 shadow-2xl shadow-purple-950/60">
        <h1 className="text-3xl font-bold text-brand-glow text-center mb-6 tracking-wide font-shoulders">
          Device Setup
        </h1>
        <Suspense>
          <DeviceSetupForm onComplete={() => router.push("/chat")} />
        </Suspense>
      </div>
    </div>
  );
}
