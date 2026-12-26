"use client";

import { Activity, Laptop, MessageSquare } from "lucide-react";
import SpotlightCard from "@/components/SpotlightCard";

interface DashboardStatsProps {
  totalDevices: number;
  onlineDevices: number;
  readyDevices: number;
  sessionsCount: number;
  sessionsLoading: boolean;
}

export default function DashboardStats({
  totalDevices,
  onlineDevices,
  readyDevices,
  sessionsCount,
  sessionsLoading,
}: DashboardStatsProps) {
  return (
    <section
      aria-label="Workspace overview"
      className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      <SpotlightCard
        spotlightColor="#ffffff"
        intensity={0.07}
        spotlightSize={220}
        borderGlow={0.3}
        proximity={80}
        className="rounded-2xl! bg-brand-glow/[0.025]! p-4! sm:p-5!"
      >
        <div className="flex items-center justify-between text-xs text-brand-glow/45">
          <span>Paired devices</span>
          <Laptop size={15} />
        </div>
        <div className="mt-3 flex items-end justify-between">
          <p className="text-3xl font-semibold tracking-tight text-brand-glow">
            {totalDevices}
          </p>
          <span className="mb-1 text-[11px] text-brand-glow/40">
            {onlineDevices} online
          </span>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-brand-glow/[0.07]">
          <div
            className="h-full rounded-full bg-status-online transition-all duration-500"
            style={{
              width: totalDevices
                ? `${(onlineDevices / totalDevices) * 100}%`
                : "0%",
            }}
          />
        </div>
      </SpotlightCard>

      <SpotlightCard
        spotlightColor="#ffffff"
        intensity={0.07}
        spotlightSize={220}
        borderGlow={0.3}
        proximity={80}
        className="rounded-2xl! bg-brand-glow/[0.025]! p-4! sm:p-5!"
      >
        <div className="flex items-center justify-between text-xs text-brand-glow/45">
          <span>Ready to control</span>
          <Activity size={15} />
        </div>
        <div className="mt-3 flex items-end justify-between">
          <p className="text-3xl font-semibold tracking-tight text-brand-glow">
            {readyDevices}
          </p>
          <span className="mb-1 text-[11px] text-brand-glow/40">
            online, unlocked, service on
          </span>
        </div>
        <p className="mt-3 text-[11px] text-brand-glow/35">
          Device status syncs live through your secure connection.
        </p>
      </SpotlightCard>

      <SpotlightCard
        spotlightColor="#ffffff"
        intensity={0.07}
        spotlightSize={220}
        borderGlow={0.3}
        proximity={80}
        className="rounded-2xl! bg-brand-glow/[0.025]! p-4! sm:p-5!"
      >
        <div className="flex items-center justify-between text-xs text-brand-glow/45">
          <span>Recent sessions</span>
          <MessageSquare size={15} />
        </div>
        <div className="mt-3 flex items-end justify-between">
          <p className="text-3xl font-semibold tracking-tight text-brand-glow">
            {sessionsLoading ? "—" : sessionsCount}
          </p>
          <span className="mb-1 text-[11px] text-brand-glow/40">
            loaded from your account
          </span>
        </div>
        <p className="mt-3 text-[11px] text-brand-glow/35">
          Synced from your Nexus account.
        </p>
      </SpotlightCard>
    </section>
  );
}
