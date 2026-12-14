"use client";

import React, { useEffect, useState } from "react";
import {
  IconSearch,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconEdit,
  IconPhoto,
  IconChevronDown,
  IconChevronUp,
  IconWifi,
  IconWifiOff,
  IconLock,
  IconLockOpen,
  IconDeviceDesktop,
  IconSettings,
  IconPlus,
} from "@tabler/icons-react";
import { Device } from "@/store/types/deviceStore.types";

import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";

export interface SidebarChatSession {
  id: string;
  title: string;
  updatedAt?: string;
}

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
  onOpenChat?: (chatId: string) => void;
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

const navItemClass =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-300 transition-colors duration-150 hover:bg-brand-overlay/70 hover:text-white";

function DeviceSettingsIcon() {
  return (
    <span className="relative inline-flex">
      <IconDeviceDesktop size={21} stroke={1.7} />
      <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-brand-card border border-brand-border/50">
        <IconSettings size={10} stroke={2} />
      </span>
    </span>
  );
}

interface DeviceItemProps {
  device: Device;
  selected: boolean;
  onSelect: () => void;
  onToggleLock: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSettings: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function DeviceItem({
  device,
  selected,
  onSelect,
  onToggleLock,
  onSettings,
}: DeviceItemProps) {
  const displayName = device.deviceName || device.name || "Nexus Device";
  const isLocked = device.hasPin && !device.isUnlocked;
  const subText = device.online ? "Online" : device.lastSeen || "Offline";

  return (
    <div
      className={`group relative flex min-h-16.25 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-150 ${
        selected
          ? "bg-brand-overlay/90 ring-1 ring-brand/40"
          : "hover:bg-brand-overlay/45"
      }`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      {/* Selected device indicator */}
      <span
        className={`absolute bottom-2.5 left-0 top-2.5 w-0.75 rounded-r-full transition-colors ${
          selected ? "bg-brand" : "bg-transparent"
        }`}
      />

      {/* Device information */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span
          className={`truncate text-[13px] font-medium ${
            selected ? "text-white" : "text-[#d0d0d0]"
          }`}
        >
          {displayName}
        </span>

        <span
          className={`truncate text-[11px] ${
            device.online ? "text-emerald-400" : "text-[#777]"
          }`}
        >
          {subText}
        </span>
      </div>

      {/* Device actions */}
      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={device.online ? "text-emerald-400" : "text-slate-500"}
          title={device.online ? "Online" : "Offline"}
        >
          {device.online ? (
            <IconWifi size={16} stroke={1.8} />
          ) : (
            <IconWifiOff size={16} stroke={1.8} />
          )}
        </span>

        <button
          type="button"
          onClick={onToggleLock}
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-white/10 ${
            isLocked
              ? "text-rose-400"
              : device.hasPin
                ? "text-emerald-400"
                : "text-[#666]"
          }`}
          title={isLocked ? "Unlock device" : "Device unlocked"}
          aria-label={
            isLocked ? `Unlock ${displayName}` : `${displayName} unlocked`
          }
        >
          {isLocked ? (
            <IconLock size={15} stroke={1.8} />
          ) : (
            <IconLockOpen size={15} stroke={1.8} />
          )}
        </button>

        <button
          type="button"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 opacity-50 transition-all hover:bg-brand-overlay/70 hover:text-white group-hover:opacity-100 focus:opacity-100"
          title="Device settings"
          aria-label={`Settings for ${displayName}`}
          onClick={onSettings}
        >
          <DeviceSettingsIcon />
        </button>
      </div>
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
  const { token, _hasHydrated } = useAuthStore();

  const activeId = selectedDeviceId ?? internalSelectedId;
  const selectedDevice = devices.find((d) => d.id === activeId);

  const selectDevice = (device: Device) => {
    setInternalSelectedId(device.id);
    onDeviceSelect?.(device);
  };

  const navigate = (page: string) => {
    onNavigate?.(page);
  };
  useEffect(() => {
    const loadChats = async () => {
      if (!token || !_hasHydrated) return;
      await onReloadChat();
    };
    loadChats();
  }, [token, _hasHydrated, onReloadChat]);
  if (collapsed) {
    return (
      <aside className="flex h-full w-14 shrink-0 flex-col items-center justify-between border-r border-brand-border/40 bg-brand-surface py-3 text-brand transition-all duration-200">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-brand-glow transition hover:bg-brand-overlay/70 hover:text-white"
            title="Expand sidebar"
            aria-label="Expand sidebar"
            onClick={onToggleCollapse}
          >
            <IconLayoutSidebarLeftExpand size={21} stroke={1.7} />
          </button>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition hover:bg-brand-overlay/70 hover:text-white"
            title="New chat"
            aria-label="New chat"
            onClick={onNewChat}
          >
            <IconEdit size={21} stroke={1.8} />
          </button>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition hover:bg-brand-overlay/70 hover:text-white"
            title="Search"
            aria-label="Search"
            onClick={() => (onSearch ? onSearch() : navigate("search"))}
          >
            <IconSearch size={21} stroke={1.7} />
          </button>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition hover:bg-brand-overlay/70 hover:text-white"
            title="Images"
            aria-label="Images"
            onClick={() => navigate("images")}
          >
            <IconPhoto size={21} stroke={1.7} />
          </button>

          <button
            type="button"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition hover:bg-brand-overlay/70 hover:text-white"
            title="Devices"
            aria-label="Devices"
            onClick={() => {
              setDevicesOpen(true);
              onToggleCollapse?.();
            }}
          >
            <IconDeviceDesktop size={21} stroke={1.8} />
            {selectedDevice && (
              <span
                className={`absolute right-2 top-2 h-2 w-2 rounded-full ${
                  selectedDevice.online
                    ? "bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.4)]"
                    : "bg-slate-500"
                }`}
              />
            )}
          </button>
        </div>

        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-border/60 bg-brand-overlay text-xs font-semibold text-brand-glow transition hover:border-brand hover:text-white"
          title="Expand sidebar"
          onClick={onToggleCollapse}
        >
          KA
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-65 shrink-0 flex-col overflow-hidden border-r border-brand-border/40 bg-brand-surface px-2.5 py-3 text-brand transition-all duration-200">
      {/* HEADER */}
      <div className="mb-5 flex h-10 shrink-0 items-center justify-between px-2">
        <span className="text-[17px] font-semibold tracking-tight text-brand-glow">
          Nexus
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-overlay/70 hover:text-white"
            title="Search"
            onClick={() => (onSearch ? onSearch() : navigate("search"))}
          >
            <IconSearch size={21} stroke={1.7} />
          </button>

          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-overlay/70 hover:text-white"
            title="Collapse sidebar"
            onClick={onToggleCollapse}
          >
            <IconLayoutSidebarLeftCollapse size={21} stroke={1.7} />
          </button>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <div className="flex shrink-0 flex-col gap-1">
        <button
          type="button"
          className={`${navItemClass} bg-brand/15 border border-brand-border/50 text-white`}
          onClick={onNewChat}
        >
          <IconEdit size={21} stroke={1.8} />
          <span>New chat</span>
        </button>

        <button
          type="button"
          className={navItemClass}
          onClick={() => navigate("images")}
        >
          <IconPhoto size={21} stroke={1.7} />
          <span>Images</span>
        </button>

        {/* DEVICES DROPDOWN */}
        <div className="mt-1 flex flex-col">
          <button
            type="button"
            className={`flex min-h-10.5 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors hover:bg-brand-overlay/70 ${
              devicesOpen ? "bg-brand-overlay/60 text-white" : "text-slate-300"
            }`}
            onClick={() => setDevicesOpen(!devicesOpen)}
            aria-expanded={devicesOpen}
          >
            <IconDeviceDesktop size={21} stroke={1.8} />

            <span>Devices</span>

            {selectedDevice && (
              <span
                className={`ml-auto h-2 w-2 rounded-full ${
                  selectedDevice.online
                    ? "bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.4)]"
                    : "bg-slate-500"
                }`}
              />
            )}

            <span className="ml-1 text-slate-400">
              {devicesOpen ? (
                <IconChevronUp size={16} />
              ) : (
                <IconChevronDown size={16} />
              )}
            </span>
          </button>

          {devicesOpen && (
            <div className="mt-2 overflow-hidden rounded-xl border border-brand-border/50 bg-brand-card p-2 shadow-lg shadow-purple-950/40">
              {/* Dropdown header */}
              <div className="mb-2 flex items-center justify-between px-2 py-1">
                <span className="text-[10px] font-semibold tracking-[1.2px] text-slate-400">
                  YOUR DEVICES
                </span>

                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-brand-overlay hover:text-white"
                  title="Add device"
                  onClick={() => navigate("add-device")}
                >
                  <IconPlus size={17} stroke={1.8} />
                </button>
              </div>

              {/* Device list */}
              <div className="flex max-h-62.5 flex-col gap-1 overflow-y-auto">
                {devices.map((device) => (
                  <DeviceItem
                    key={device.id}
                    device={device}
                    selected={activeId === device.id}
                    onSelect={() => selectDevice(device)}
                    onToggleLock={(e) => {
                      e.stopPropagation();
                      if (onDeviceLockToggle) {
                        onDeviceLockToggle(device);
                      } else {
                        console.log(
                          "triggering the unlocking popup to unlock device",
                          device,
                        );
                      }
                    }}
                    onSettings={(e) => {
                      e.stopPropagation();
                      onDeviceSettings?.(device);
                    }}
                  />
                ))}

                {isDeviceLoading && devices.length === 0 && (
                  <div className="flex items-center justify-center gap-2 px-3 py-5 text-xs text-slate-400">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
                    <span>Loading devices...</span>
                  </div>
                )}

                {!isDeviceLoading && devices.length === 0 && (
                  <div className="px-3 py-5 text-center text-xs text-[#777]">
                    No devices connected
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RECENT CHATS */}
      <div className="mt-7 flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="mb-2 shrink-0 px-3 text-[12px] font-medium text-slate-400">
          Recents
        </div>

        <div className="flex flex-col gap-0.5 overflow-y-auto pr-1">
          {chats.map((chat) => (
            <button
              type="button"
              key={chat.id}
              className={`w-full truncate rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-brand-overlay/60 hover:text-white ${
                activeChatId === chat.id
                  ? "bg-brand-overlay/80 text-white"
                  : "text-slate-300"
              }`}
              onClick={() => onOpenChat?.(chat.id)}
              title={chat.title}
            >
              {chat.title}
            </button>
          ))}

          {chats.length === 0 && (
            <div className="px-3 py-4 text-xs text-slate-500">No chats yet</div>
          )}
        </div>
      </div>

      {/* BOTTOM PROFILE */}
      <div className="mt-2 flex shrink-0 items-center justify-between border-t border-brand-border/40 px-2 pb-1 pt-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-overlay border border-brand-border/60 text-xs font-semibold text-brand-glow">
            KA
          </div>

          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[13px] font-medium text-white">
              Kashif
            </span>
            <span className="text-[11px] text-slate-400">Free</span>
          </div>
        </div>

        <button
          type="button"
          className="rounded-lg border border-brand-border/60 px-3 py-1.5 text-[11px] font-medium text-brand-glow transition hover:border-brand hover:bg-brand/15 hover:text-white"
          onClick={() => navigate("upgrade")}
        >
          Upgrade
        </button>
      </div>
    </aside>
  );
}
