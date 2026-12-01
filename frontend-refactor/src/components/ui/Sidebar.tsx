"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronRight,
  LayoutDashboard,
  LaptopMinimal,
  MessageSquareText,
  Settings,
  Bot,
} from "lucide-react";
import SideButton, { type SideButtonStatus } from "@/components/ui/SideButton";

type SidebarItem = {
  label: string;
  icon: ReactNode;
  routeLink: string;
  statuses?: SideButtonStatus[];
  children?: { label: string; count?: number }[];
};

const items: SidebarItem[] = [
  { label: "Dashboard", icon: <LayoutDashboard />, routeLink: "/dashboard" },
  {
    label: "Chat",
    icon: <MessageSquareText />,
    routeLink: "/chat",
    statuses: [{ value: 5, label: "Unread messages" }],
    children: [{ label: "All conversations", count: 5 }, { label: "Archived" }],
  },
  {
    label: "Agents",
    icon: <Bot />,
    routeLink: "/agents",
    statuses: [
      { value: 4, label: "Online", color: "green" },
      { value: 1, label: "Needs attention", color: "amber" },
    ],
  },
  { label: "Devices", routeLink: "/devices", icon: <LaptopMinimal /> },
  { label: "Settings", routeLink: "/settings", icon: <Settings /> },
];

const Sidebar = () => {
  const [isHovered, setIsHovered] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>("Chat");
  const [activeItem, setActiveItem] = useState("Chat");
  const collapsed = !isHovered && !isPinnedOpen;

  const handleItemClick = (item: SidebarItem) => {
    setActiveItem(item.label);
    if (item.children) {
      setExpandedItem((current) =>
        current === item.label ? null : item.label,
      );
    }
  };

  return (
    <aside
      aria-label="Main sidebar"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`flex h-full min-h-[440px] flex-col rounded-[2rem] bg-[#43288d] px-3 py-4 text-white shadow-xl transition-[width] duration-300 ${
        collapsed ? "w-[88px]" : "w-[288px]"
      }`}
    >
      <nav className="flex flex-1 flex-col gap-2" aria-label="Main navigation">
        {items.map((item) => (
          <SideButton
            routeLink={item.routeLink}
            key={item.label}
            label={item.label}
            icon={item.icon}
            collapsed={collapsed}
            active={activeItem === item.label}
            expanded={expandedItem === item.label}
            onClick={() => handleItemClick(item)}
            statuses={item.statuses}
          >
            {item.children?.map((child) => (
              <button
                key={child.label}
                type="button"
                onClick={() => setActiveItem(item.label)}
                className="flex items-center justify-between rounded-md px-2 py-2 text-left text-sm text-purple-100 hover:bg-black/20"
              >
                <span>{child.label}</span>
                {child.count !== undefined && (
                  <span className="rounded bg-purple-500 px-1.5 py-0.5 text-xs font-semibold text-white">
                    {child.count}
                  </span>
                )}
              </button>
            ))}
          </SideButton>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => setIsPinnedOpen((value) => !value)}
        aria-label={
          isPinnedOpen ? "Unpin expanded sidebar" : "Keep sidebar expanded"
        }
        aria-pressed={isPinnedOpen}
        className={`mt-4 flex w-full items-center rounded-full bg-purple-400/35 p-1 text-left transition hover:bg-purple-300/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-200 ${
          collapsed ? "justify-center" : "gap-3"
        }`}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-purple-400 text-2xl font-bold">
          K
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-semibold leading-6">
                Kashif
              </span>
              <span className="block truncate text-xs text-purple-100/80">
                kashifahmead8755@gmail.com
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="mr-2 h-7 w-7 shrink-0"
            />
          </>
        )}
      </button>
    </aside>
  );
};

export default Sidebar;
