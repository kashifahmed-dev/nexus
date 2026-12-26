"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  IconDeviceDesktop,
  IconEdit,
  IconLayoutSidebarLeftExpand,
  IconPhoto,
  IconPlugConnected,
} from "@tabler/icons-react";
import { useAuthStore } from "@/store/userData.store";
import type { Device } from "@/store/types/deviceStore.types";
import SidebarHeader from "./sidebar/SidebarHeader";
import SidebarNavigation from "./sidebar/SidebarNavigation";
import SidebarDevices from "./sidebar/SidebarDevices";
import SidebarRecentChats from "./sidebar/SidebarRecentChats";
import SidebarProfile from "./sidebar/SidebarProfile";
import type { SidebarChatSession } from "./sidebar/SidebarRecentChats";
interface SidebarProps {
  devices?: Device[];
  isDeviceLoading?: boolean;
  chats?: SidebarChatSession[];
  selectedDeviceId?: string | null;
  activeChatId?: string | null;
  onDeviceSelect?: (device: Device) => void;
  onDeviceLockToggle?: (device: Device) => void;
  onDeviceSettings?: (device: Device) => void;
  onReloadChat: () => Promise<void>;
  onNewChat?: () => void;
  onNavigate?: (page: string) => void;
  onOpenChat?: (id: string) => void;
  onSearch?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}
const defaultDevices: Device[] = [
  {
    id: "pc-1",
    deviceName: "My Computer",
    lastSeen: "Online",
    online: true,
    hasPin: true,
    isUnlocked: true,
  },
  {
    id: "pc-2",
    deviceName: "Office PC",
    lastSeen: "Last seen 2 hrs ago",
    online: false,
    hasPin: true,
    isUnlocked: false,
  },
  {
    id: "pc-3",
    deviceName: "Laptop",
    lastSeen: "Last seen yesterday",
    online: false,
    hasPin: false,
    isUnlocked: false,
  },
];
const defaultChats: SidebarChatSession[] = [
  { id: "chat-10", title: "Connect ChatGPT Antigravity (10)" },
  { id: "chat-9", title: "Connect ChatGPT Antigravity (9)" },
  { id: "chat-8", title: "Connect ChatGPT Antigravity (8)" },
];
function SidebarRail({
  onExpand,
  onNewChat,
  onNavigate,
  onDevices,
  userName,
  online,
}: {
  onExpand?: () => void;
  onNewChat?: () => void;
  onSearch?: () => void;
  onNavigate: (p: string) => void;
  onDevices: () => void;
  userName?: string | null;
  online: boolean;
}) {
  const items = [
    { label: "New chat", icon: <IconEdit size={18} />, run: onNewChat },
    // { label: "Search", icon: <IconSearch size={18} />, run: onSearch },
    {
      label: "Images",
      icon: <IconPhoto size={18} />,
      run: () => onNavigate("images"),
    },
    {
      label: "MCP Connect",
      icon: <IconPlugConnected size={18} />,
      run: () => onNavigate("mcp"),
    },
  ];
  return (
    <div className="flex h-full w-[60px] shrink-0 flex-col items-center justify-between py-3">
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={onExpand}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="sidebar-icon-button h-10 w-10"
        >
          <IconLayoutSidebarLeftExpand size={18} />
        </button>
        <div className="my-1 h-px w-7 bg-brand-glow/10" />
        {items.map((i) => (
          <button
            key={i.label}
            onClick={i.run}
            title={i.label}
            aria-label={i.label}
            className="sidebar-icon-button h-10 w-10"
          >
            {i.icon}
          </button>
        ))}
        <button
          onClick={onDevices}
          title="Devices"
          aria-label="Devices"
          className="relative sidebar-icon-button h-10 w-10"
        >
          <IconDeviceDesktop size={18} />
          {online && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-status-online ring-2 ring-brand-surface" />
          )}
        </button>
      </div>
      <button
        onClick={onExpand}
        title={userName || "Expand sidebar"}
        aria-label="Expand sidebar"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-glow/15 bg-brand-glow text-[10px] font-bold text-brand-base"
      >
        {userName?.trim().slice(0, 2).toUpperCase() || "NX"}
      </button>
    </div>
  );
}
export default function Sidebar({
  devices = defaultDevices,
  isDeviceLoading = false,
  chats = defaultChats,
  selectedDeviceId,
  activeChatId,
  onDeviceSelect,
  onDeviceLockToggle,
  onDeviceSettings,
  onNewChat,
  onNavigate,
  onOpenChat,
  onReloadChat,
  onSearch,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState(
    selectedDeviceId ?? devices[0]?.id ?? "",
  );
  const { token, _hasHydrated, user } = useAuthStore();
  const activeDeviceId = selectedDeviceId ?? internalSelectedId;
  const onlineCount = devices.filter((d) => d.online).length;
  const navigate = (page: string) => onNavigate?.(page);
  const search = () => (onSearch ? onSearch() : navigate("search"));

  useEffect(() => {
    if (token && _hasHydrated) void onReloadChat();
  }, [token, _hasHydrated, onReloadChat]);
  const prefersReducedMotion = useReducedMotion();
  const selectDevice = (device: Device) => {
    setInternalSelectedId(device.id);
    onDeviceSelect?.(device);
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 60 : 268 }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
      }
      className="flex h-full max-w-[85vw] shrink-0 flex-col overflow-hidden border-r border-brand-glow/[0.08] bg-brand-surface"
    >
      <AnimatePresence mode="wait" initial={false}>
        {collapsed ? (
          <motion.div
            key="rail"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="flex h-full w-[60px] shrink-0"
          >
            <SidebarRail
              onExpand={onToggleCollapse}
              onNewChat={onNewChat}
              onSearch={search}
              onNavigate={navigate}
              onDevices={() => {
                setDevicesOpen(true);
                onToggleCollapse?.();
              }}
              userName={user?.name}
              online={Boolean(
                devices.find((d) => d.id === activeDeviceId)?.online,
              )}
            />
          </motion.div>
        ) : (
          <motion.div
            key="expanded"
            initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full w-[268px] shrink-0 flex-col overflow-hidden px-3 py-3"
          >
            <SidebarHeader onSearch={search} onCollapse={onToggleCollapse} />
            <SidebarNavigation
              devicesOpen={devicesOpen}
              onDevicesToggle={() => setDevicesOpen((v) => !v)}
              onlineDeviceCount={onlineCount}
              onNavigate={navigate}
            />
            <AnimatePresence initial={false}>
              {devicesOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <SidebarDevices
                    devices={devices}
                    loading={isDeviceLoading}
                    selectedDeviceId={activeDeviceId}
                    onSelect={selectDevice}
                    onLockToggle={onDeviceLockToggle}
                    onSettings={onDeviceSettings}
                    onAdd={() => navigate("add-device")}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <SidebarRecentChats
              chats={chats}
              activeChatId={activeChatId}
              onOpenChat={onOpenChat}
              onNewChat={onNewChat}
            />
            <SidebarProfile
              name={user?.name}
              email={user?.email}
              onSettings={() => navigate("settings")}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}
