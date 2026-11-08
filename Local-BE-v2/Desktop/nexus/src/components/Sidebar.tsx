import React from "react";
import nexusLogo from "../../assets/nexus-main-icon.png";
import { Monitor, ClipboardList, Settings } from "lucide-react";
type Tab = "device" | "activity" | "settings";

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const NAV_ITEMS: { tab: Tab; icon: React.FC<any>; label: string }[] = [
  { tab: "device", icon: Monitor, label: "Device" },
  { tab: "activity", icon: ClipboardList, label: "Activity" },
];

const Sidebar = ({ activeTab, onTabChange }: SidebarProps) => {
  return (
    <aside className="flex flex-col w-48 h-full bg-brand-surface/80 border-r border-brand-border/30 p-3 shrink-0 select-none backdrop-blur-xl">
      {/* ── Brand Header ── */}
      <div className="flex items-center gap-2.5 mb-3 border-b border-brand-border/20">
        <div className="flex items-center justify-center ">
          <img
            src={nexusLogo}
            alt="Nexus Logo"
            className="w-10 h-10 object-contain"
          />
        </div>
        <div className="flex flex-col">
          <span className="text-xl font-bold text-white tracking-wider uppercase font-mono">
            Nexus
          </span>
          <span className="text-[10px] text-brand-glow font-mono tracking-tight">
            Desktop Agent
          </span>
        </div>
      </div>

      {/* ── Navigation Links ── */}
      <nav className="flex flex-col gap-1.5 flex-1">
        {NAV_ITEMS.map(({ tab, icon: Icon, label }) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => onTabChange(tab)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold
                transition-all duration-200 text-left cursor-pointer
                ${
                  isActive
                    ? "bg-brand/20 text-brand-glow border border-brand-border/60 shadow-[0_0_16px_rgba(168,85,247,0.2)]"
                    : "text-zinc-400 hover:text-white hover:bg-brand-surface/90 hover:border hover:border-brand-border/30"
                }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${isActive ? "text-brand-glow" : "text-zinc-400"}`}
              />
              <span className="tracking-wide">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Settings at Bottom ── */}
      <button
        type="button"
        title="Settings"
        aria-label="Settings"
        onClick={() => onTabChange("settings")}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold
          transition-all duration-200 text-left cursor-pointer
          ${
            activeTab === "settings"
              ? "bg-brand/20 text-brand-glow border border-brand-border/60 shadow-[0_0_16px_rgba(168,85,247,0.2)]"
              : "text-zinc-400 hover:text-white hover:bg-brand-surface/90 hover:border hover:border-brand-border/30"
          }`}
      >
        <Settings
          className={`w-4 h-4 shrink-0 transition-colors ${activeTab === "settings" ? "text-brand-glow" : "text-zinc-400"}`}
        />
        <span className="tracking-wide">Settings</span>
      </button>
    </aside>
  );
};

export default Sidebar;
export type { Tab };
