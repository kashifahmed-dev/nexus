"use client";

import React, { Suspense, useState } from "react";
import Card from "@/app/components/Auth/Card";
import HeroSection from "@/app/components/Auth/HeroSection";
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
    <div className="flex-1 w-full flex flex-col items-center justify-center px-4 py-8 md:px-8 md:py-12 overflow-y-auto">
      <div
        className={`w-full ${cardType === "Login" ? "max-w-5xl" : "max-w-7xl"} grid grid-cols-1 md:grid-cols-2 gap-(--gap) [--gap:2.5rem] md:[--gap:4.5rem] lg:[--gap:5rem] items-center`}
      >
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
  );
};

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <AuthContent />
    </Suspense>
  );
}
