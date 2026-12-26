"use client";

import { IconBrain, IconLoader2, IconSend } from "@tabler/icons-react";
import { motion } from "motion/react";
import ShinyText from "@/components/ShinyText";

export type LivePhase = "sending" | "thinking" | "working" | null;

interface LivePhaseStatusProps {
  phase: LivePhase;
}

export default function LivePhaseStatus({ phase }: LivePhaseStatusProps) {
  if (!phase) return null;

  const config = {
    sending: {
      label: "Sending to Nexus...",
      icon: <IconSend size={13} stroke={1.8} />,
    },
    thinking: {
      label: "Thinking...",
      icon: <IconBrain size={13} stroke={1.8} />,
    },
    working: {
      label: "Nexus is working...",
      icon: <IconLoader2 size={13} stroke={1.8} className="animate-spin" />,
    },
  }[phase];

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="flex items-center gap-2 px-1 py-1 text-xs text-brand-glow/70"
    >
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-brand/35 bg-brand/10 text-brand-glow/85">
        {config.icon}
      </span>
      <ShinyText
        text={config.label}
        color="#737373"
        shineColor="#ffffff"
        speed={2.2}
        delay={0.4}
        className="text-xs font-medium"
      />
    </motion.div>
  );
}
