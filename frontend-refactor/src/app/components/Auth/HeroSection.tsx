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
  <div className="flex flex-col items-center justify-center p-4 bg-to-b from-brand-border to-brand-base border border-purple-500/20 rounded-2xl backdrop-blur-sm hover:border-purple-400/40 transition">
    <div className="text-purple-300 mb-2">{icon}</div>
    <span className="text-xs font-medium text-white text-center leading-tight">
      {title}
    </span>
  </div>
);

const HeroSection = ({ cardType }: HeroSectionProps) => {
  const isLogin = cardType === "Login";

  return (
    <div className="flex flex-col justify-center max-w-full px-4">
      {/* Title */}
      <h1 className="text-3xl md:text-5xl tracking-tight text-white mb-4 leading-tight">
        {isLogin ? (
          <div className="text-3xl md:text-5xl tracking-tight text-white mb-4 leading-tight">
            Welcome Back to the <br />
            <span className="text-purple-400 drop-shadow-[0_0_20px_rgba(168,85,247,0.4)] font-extrabold">
              Nexus Ecosystem
            </span>
          </div>
        ) : (
          <div className="text-4xl md:text-6xl font-bold font-shoulders tracking-wider uppercase text-white mb-4 leading-tight">
            READY TO CONTROL YOUR PC <br />
            <span className="text-purple-400 drop-shadow-[0_0_20px_rgba(168,85,247,0.4)]">
              WITH PURE INTELLIGENCE
            </span>
          </div>
        )}
      </h1>

      {/* Subtitle (Hidden on mobile, visible on desktop) */}
      <p className="hidden md:block text-sm md:text-base text-purple-200/70 mb-8 leading-relaxed">
        {isLogin
          ? "Your central hub for intelligent AI agents and seamless workflows. Log in to take command, automate your tasks, and connect your digital workspace in one place."
          : "Your central hub for intelligent AI agents and seamless workflows. Bring the AI Intelligence in daily workflows by joining nexus ecosystem now."}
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
