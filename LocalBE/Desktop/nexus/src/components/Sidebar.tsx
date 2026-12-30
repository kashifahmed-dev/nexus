import React from "react";
import nexusLogo from "../../assets/nexus-main-icon.png";
import { ClipboardList, Settings, ArrowLeft } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

export type Tab = "device" | "activity" | "settings";

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const Sidebar = ({ activeTab, onTabChange }: SidebarProps) => {
  const version = useNexusStore((state) => state.version);

  return (
    <header className="flex items-center justify-between px-6 h-12 border-b border-white/[0.06] bg-[#090909] shrink-0 select-none">
      {/* Left: Minimal Brand or Back Button */}
      <div className="flex items-center gap-2.5 min-w-0">
        {activeTab !== "device" ? (
          <button
            type="button"
            onClick={() => onTabChange("device")}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <img
              src={nexusLogo}
              alt="Nexus"
              className="w-5 h-5 object-contain shrink-0"
            />
            <span className="text-xs font-semibold text-zinc-200 tracking-wide">
              Nexus
            </span>
            <span className="text-[10px] font-mono text-zinc-600">{version}</span>
          </div>
        )}
      </div>

      {/* Right: Quiet Utility Icon Actions */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          title="Activity"
          aria-label="Activity"
          onClick={() => onTabChange(activeTab === "activity" ? "device" : "activity")}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            activeTab === "activity"
              ? "bg-white/[0.1] text-white"
              : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={() => onTabChange(activeTab === "settings" ? "device" : "settings")}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            activeTab === "settings"
              ? "bg-white/[0.1] text-white"
              : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]"
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

export default Sidebar;
