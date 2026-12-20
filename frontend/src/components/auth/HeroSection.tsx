import React from "react";
import {
  IconBolt,
  IconShieldCheck,
  IconPointer,
  IconBrain,
} from "@tabler/icons-react";

type HeroSectionProps = {
  cardType: "Login" | "Register" | "ResetPassword" | "DeviceSetup";
};
type FeatureCardProps = {
  icon: React.ReactNode;
  title: string;
};

const FeatureCard = ({ icon, title }: FeatureCardProps) => (
  <div className="flex flex-col items-center justify-center p-4 bg-linear-to-b from-brand-card/85 to-brand-base/90 border border-brand-border/40 rounded-2xl backdrop-blur-sm hover:border-brand/50 transition">
    <div className="text-purple-300 mb-2">{icon}</div>
    <span className="text-xs font-medium text-brand-glow text-center leading-tight">
      {title}
    </span>
  </div>
);

const HeroSection = ({ cardType }: HeroSectionProps) => {
  const isLogin = cardType === "Login";

  return (
    <div className="flex flex-col justify-center w-full max-w-xl px-2 md:px-4">
      <div className="inline-flex items-center gap-2 self-start px-3 py-1 mb-5 rounded-full bg-brand/10 border border-brand/30 text-xs font-medium text-brand-glow">
        <span className="w-1.5 h-1.5 rounded-full bg-status-online animate-pulse" />
        <span>Zero-Trust Desktop Agent Â· v2.0</span>
      </div>

      {/* Title */}
      <h1 className="mb-4 leading-tight">
        {isLogin ? (
          <span className="block text-4xl md:text-6xl font-bold font-shoulders tracking-wider uppercase text-brand-glow">
            Welcome Back <span className="whitespace-nowrap">to the</span>{" "}
            <br />
            <span className="text-brand-hover drop-shadow-[0_0_20px_rgba(255,255,255,0.12)]">
              Nexus Ecosystem
            </span>
          </span>
        ) : (
          <span className="block text-4xl md:text-6xl font-bold font-shoulders tracking-wider uppercase text-brand-glow">
            READY TO CONTROL YOUR PC <br />
            <span className="text-brand-hover drop-shadow-[0_0_20px_rgba(255,255,255,0.12)]">
              WITH PURE INTELLIGENCE
            </span>
          </span>
        )}
      </h1>

      {/* Subtitle (Hidden on mobile, visible on desktop) */}
      <p className="hidden md:block text-sm md:text-base text-purple-200/70 mb-8 leading-relaxed">
        {isLogin
          ? "Your central hub for intelligent AI agents and seamless workflows. Log in to take command, automate your tasks, and connect your digital workspace in one place."
          : "Your central hub for intelligent AI agents and seamless workflows. Bring AI intelligence into daily workflows by joining the Nexus ecosystem now."}
      </p>
      {isLogin ? (
        <div className="hidden md:grid grid-cols-3 gap-3 w-full">
          <FeatureCard icon={<IconBolt size={22} />} title="Fast Execution" />
          <FeatureCard
            icon={<IconShieldCheck size={22} />}
            title="Secure Environment"
          />
          <FeatureCard icon={<IconPointer size={22} />} title="Easy Setup" />
        </div>
      ) : (
        <div className="hidden md:grid grid-cols-2 gap-3 w-full ">
          <FeatureCard icon={<IconBolt size={22} />} title="Fast Execution" />
          <FeatureCard icon={<IconBrain size={22} />} title="AI Intelligence" />
          <FeatureCard
            icon={<IconShieldCheck size={22} />}
            title="Secure Environment"
          />
          <FeatureCard icon={<IconPointer size={22} />} title="Easy Setup" />
        </div>
      )}
    </div>
  );
};

export default HeroSection;
