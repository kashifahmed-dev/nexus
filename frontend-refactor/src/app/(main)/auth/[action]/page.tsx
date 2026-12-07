"use client";

import { Suspense, useState } from "react";
import Card from "@/components/auth/Card";
import HeroSection from "@/components/auth/HeroSection";
import { useParams } from "next/navigation";

const AuthContent = () => {
  const param = useParams<{ action: string }>();

  // 1. Determine initial mode from URL param
  // 1. Determine initial mode from URL param
  const initialMode =
    param?.action === "register"
      ? "Register"
      : param?.action === "reset-password"
        ? "ResetPassword"
        : "Login";

  const [cardType, setCardType] = useState<
    "Login" | "Register" | "ResetPassword"
  >(initialMode);

  // 2. Make isLogin a TRUE boolean based on cardType state!
  const isLogin = cardType === "Login";

  const toggleMode = () => {
    const nextMode = cardType === "Login" ? "Register" : "Login";
    setCardType(nextMode);
    // Smoothly update the URL without a full page reload:
    window.history.replaceState(null, "", `/auth/${nextMode.toLowerCase()}`);
  };

  return (
    <div className="relative flex-1 w-full flex flex-col justify-between px-4 py-6 md:px-10 md:py-8 overflow-y-auto overflow-x-hidden bg-brand-base">
      {/* Telemetry Grid + Purple Aura Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      >
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(168,85,247,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(168,85,247,0.07)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_45%,#000_35%,transparent_85%)]"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,rgba(168,85,247,0.14),rgba(18,12,34,0.35)_55%,transparent_80%)]"
        />
      </div>

      <div className="relative z-10 flex-1 w-full flex items-center justify-center py-4">
        <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 gap-(--gap) [--gap:2.5rem] md:[--gap:4rem] lg:[--gap:5.5rem] xl:[--gap:7rem] items-center">
          {/* Hero Text Column */}
          <div
            className={`flex justify-center transition-transform duration-700 ease-in-out ${
              isLogin
                ? "md:translate-x-0"
                : "md:translate-x-[calc(100%+var(--gap))]"
            }`}
          >
            <HeroSection cardType={cardType} />
          </div>

          {/* Card Column */}
          <div
            className={`flex justify-center transition-transform duration-700 ease-in-out ${
              isLogin
                ? "md:translate-x-0"
                : "md:-translate-x-[calc(100%+var(--gap))]"
            }`}
          >
            <Card key={cardType} cardType={cardType} onToggle={toggleMode} />
          </div>
        </div>
      </div>

      {/* Bottom Trust Strip */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/45">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-status-online" />
          Hardware-Bound Pairing · End-to-End Encrypted WebSocket
        </span>
        <span>Nexus AI · Zero-Trust Desktop Automation</span>
      </footer>
    </div>
  );
};

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <AuthContent />
    </Suspense>
  );
}
