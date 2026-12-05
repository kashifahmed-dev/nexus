import React from "react";
import nexusLogo from "../../assets/nexus-main-icon.png";
import { Monitor, ClipboardList, Settings } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

type Tab = "device" | "activity" | "settings";

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const NAV_ITEMS: {
  tab: Tab;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}[] = [
  { tab: "device", icon: Monitor, label: "Device" },
  { tab: "activity", icon: ClipboardList, label: "Activity" },
];

const Sidebar = ({ activeTab, onTabChange }: SidebarProps) => {
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isServiceEnabled = useNexusStore((state) => state.isServiceEnabled);

  const statusDotClass = !isConnected
    ? "bg-rose-500"
    : !isServiceEnabled
      ? "bg-zinc-500"
      : isCloudConnected
        ? "bg-emerald-400"
        : "bg-amber-400";

  return (
    <aside className="flex flex-col w-52 h-full           bg-[radial-gradient(ellipse_80%_50%_at_20%_-10%,rgba(168,85,247,0.14),transparent),radial-gradient(ellipse_60%_50%_at_90%_100%,rgba(91,33,182,0.10),transparent)] border-r border-white/[0.07] p-3.5 shrink-0 select-none">
      {/* ── Brand Header ── */}
      <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9  border-white/[0.08] flex items-center justify-center shrink-0">
            <img
              src={nexusLogo}
              alt="Nexus Logo"
              className="w-7 h-7 object-contain"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold text-white tracking-wider uppercase">
              Nexus
            </span>
            <span className="text-[10px] text-zinc-400 font-medium truncate">
              Desktop Companion
            </span>
          </div>
        </div>
        <span className="px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.07] text-[9px] font-mono text-zinc-400 shrink-0">
          v3.1
        </span>
      </div>

      {/* ── Navigation Links ── */}
      <nav className="flex flex-col gap-1 flex-1">
        {NAV_ITEMS.map(({ tab, icon: Icon, label }) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => onTabChange(tab)}
              className={`group relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium
                border transition-all duration-150 text-left cursor-pointer
                ${
                  isActive
                    ? "bg-brand/15 text-white border-brand/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-zinc-400 border-transparent hover:text-zinc-100 hover:bg-white/[0.04]"
                }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-brand-glow"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                <span>{label}</span>
              </span>
              {tab === "device" && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotClass}`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* ── Settings at Bottom ── */}
      <div className="pt-3 border-t border-white/[0.06]">
        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={() => onTabChange("settings")}
          className={`group flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-medium
            border transition-all duration-150 text-left cursor-pointer
            ${
              activeTab === "settings"
                ? "bg-brand/15 text-white border-brand/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                : "text-zinc-400 border-transparent hover:text-zinc-100 hover:bg-white/[0.04]"
            }`}
        >
          <Settings
            className={`w-4 h-4 shrink-0 transition-colors ${
              activeTab === "settings"
                ? "text-brand-glow"
                : "text-zinc-500 group-hover:text-zinc-300"
            }`}
          />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
export type { Tab };
