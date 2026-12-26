"use client";

import { usePathname } from "next/navigation";
import {
  IconChevronDown,
  IconDeviceDesktop,
  IconPhoto,
  IconPlugConnected,
} from "@tabler/icons-react";

export default function SidebarNavigation({
  devicesOpen,
  onDevicesToggle,
  onlineDeviceCount,
  onNavigate,
}: {
  devicesOpen: boolean;
  onDevicesToggle: () => void;
  onlineDeviceCount: number;
  onNavigate: (page: string) => void;
}) {
  const pathname = usePathname();
  const isImages = pathname?.startsWith("/images");
  const isMcp = pathname?.startsWith("/mcp");

  const base =
    "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-glow/40 cursor-pointer";
  const idle =
    "border-transparent text-brand-glow/60 hover:bg-brand-glow/[0.05] hover:text-brand-glow";
  const active =
    "border-brand-glow/[0.09] bg-brand-glow/[0.07] text-brand-glow";

  return (
    <nav
      aria-label="Sidebar navigation"
      className="flex shrink-0 flex-col gap-1 pt-3"
    >
      <button
        type="button"
        onClick={() => onNavigate("images")}
        aria-current={isImages ? "page" : undefined}
        className={`${base} ${isImages ? active : idle}`}
      >
        <IconPhoto size={17} stroke={1.7} />
        <span>Images</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate("mcp")}
        aria-current={isMcp ? "page" : undefined}
        className={`${base} ${isMcp ? active : idle}`}
      >
        <IconPlugConnected size={17} stroke={1.7} />
        <span>MCP Connect</span>
      </button>

      <button
        type="button"
        onClick={onDevicesToggle}
        aria-expanded={devicesOpen}
        aria-controls="sidebar-device-list"
        className={`${base} ${
          devicesOpen
            ? "border-brand-glow/[0.07] bg-brand-glow/[0.045] text-brand-glow"
            : idle
        }`}
      >
        <IconDeviceDesktop size={17} stroke={1.7} />
        <span>Devices</span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px]">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-medium ${
              onlineDeviceCount > 0
                ? "bg-status-online/10 text-status-online"
                : "text-brand-glow/45"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                onlineDeviceCount > 0
                  ? "bg-status-online"
                  : "bg-brand-glow/30"
              }`}
            />
            {onlineDeviceCount}
          </span>
          <IconChevronDown
            size={14}
            className={`text-brand-glow/45 transition-transform duration-200 ${
              devicesOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>
    </nav>
  );
}
