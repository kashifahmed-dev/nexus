"use client";

import React, { useEffect, useState } from "react";
import {
  IconBolt,
  IconChevronDown,
  IconChevronUp,
  IconDeviceDesktop,
  IconEdit,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconLock,
  IconLockOpen,
  IconMessageCircle,
  IconPhoto,
  IconPlugConnected,
  IconPlus,
  IconSearch,
  IconSettings,
} from "@tabler/icons-react";
import { Device } from "@/store/types/deviceStore.types";
import { useAuthStore } from "@/store/userData.store";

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

const iconBtnClass =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-all duration-150 hover:bg-brand-overlay/70 hover:text-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer";

const railBtnClass =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-all duration-150 hover:bg-brand-overlay/70 hover:text-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer";

interface DeviceItemProps {
  device: Device;
  selected: boolean;
  onSelect: () => void;
  onToggleLock: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSettings: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function formatLastSeen(value?: string) {
  if (!value) return "Offline";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Offline";

  const minutes = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 60_000),
  );

  if (minutes < 1) return "Offline · just now";
  if (minutes < 60) return `Offline · ${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Offline · ${hours}h ago`;

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  return `Offline · ${formattedDate}`;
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
  const subText = device.online ? "Online" : formatLastSeen(device.lastSeen);

  return (
    <div
      className={`group relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 transition-all duration-150 ${
        selected
          ? "bg-brand-overlay/75 border border-brand/40 shadow-[0_0_16px_rgba(167,139,250,0.08)]"
          : "border border-transparent hover:border-brand-border/40 hover:bg-brand-overlay/40"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0 top-2 bottom-2 w-0.5 rounded-full transition-colors ${
          selected
            ? "bg-brand shadow-[0_0_8px_rgba(167,139,250,0.7)]"
            : "bg-transparent"
        }`}
      />

      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`Select device ${displayName}`}
        title={displayName}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
      >
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            device.online
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-brand-border/40 bg-brand-base/60 text-zinc-500"
          }`}
        >
          <IconDeviceDesktop className="h-4 w-4 shrink-0" stroke={1.7} />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`truncate text-[13px] font-semibold leading-tight ${
              selected ? "text-white" : "text-zinc-200"
            }`}
          >
            {displayName}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[10px]">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                device.online ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
              }`}
            />
            <span
              className={device.online ? "text-emerald-400" : "text-zinc-400"}
            >
              {subText}
            </span>
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
        <span
          title={
            device.service
              ? "Companion service active"
              : "Companion service paused"
          }
          aria-label={
            device.service
              ? `${displayName} service active`
              : `${displayName} service paused`
          }
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
            device.service ? "text-brand-hover" : "text-zinc-500"
          }`}
        >
          <IconBolt className="h-3.5 w-3.5 shrink-0" stroke={1.8} />
        </span>

        <button
          type="button"
          onClick={onToggleLock}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-all duration-150 hover:bg-brand-surface/80 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer ${
            isLocked
              ? "text-rose-400"
              : device.hasPin
                ? "text-emerald-400"
                : "text-zinc-500"
          }`}
          title={
            isLocked
              ? "Unlock device"
              : device.hasPin
                ? "Device unlocked"
                : "No device PIN"
          }
          aria-label={
            isLocked
              ? `Unlock ${displayName}`
              : device.hasPin
                ? `${displayName} unlocked`
                : `${displayName} has no PIN`
          }
        >
          {isLocked ? (
            <IconLock className="h-3.5 w-3.5 shrink-0" stroke={1.9} />
          ) : (
            <IconLockOpen className="h-3.5 w-3.5 shrink-0" stroke={1.9} />
          )}
        </button>

        <button
          type="button"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-all duration-150 hover:bg-brand-surface/80 hover:text-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
          title="Device settings"
          aria-label={`Settings for ${displayName}`}
          onClick={onSettings}
        >
          <IconSettings className="h-3.5 w-3.5 shrink-0" stroke={1.8} />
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
  const onlineDeviceCount = devices.filter((device) => device.online).length;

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

  const user = useAuthStore((state) => state.user);
  const nameChar = user?.name?.trim().slice(0, 2).toUpperCase() || "NX";

  if (collapsed) {
    return (
      <aside className="flex h-full w-15 shrink-0 flex-col items-center justify-between border-r border-brand-border/40 bg-brand-surface/75 py-3 backdrop-blur-xl transition-all duration-200">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            className={`${railBtnClass} text-brand-glow`}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            onClick={onToggleCollapse}
          >
            <IconLayoutSidebarLeftExpand
              className="h-5 w-5 shrink-0"
              stroke={1.7}
            />
          </button>

          <div className="my-0.5 h-px w-7 bg-brand-border/40" />

          <button
            type="button"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/40 bg-brand/15 text-brand-glow shadow-[0_0_16px_rgba(167,139,250,0.14)] transition-all duration-150 hover:border-brand-hover hover:bg-brand/25 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
            title="New chat"
            aria-label="New chat"
            onClick={onNewChat}
          >
            <IconEdit className="h-4.5 w-4.5 shrink-0" stroke={1.8} />
          </button>

          <button
            type="button"
            className={railBtnClass}
            title="Search"
            aria-label="Search"
            onClick={() => (onSearch ? onSearch() : navigate("search"))}
          >
            <IconSearch className="h-4.5 w-4.5 shrink-0" stroke={1.7} />
          </button>

          <button
            type="button"
            className={railBtnClass}
            title="Images"
            aria-label="Images"
            onClick={() => navigate("images")}
          >
            <IconPhoto className="h-4.5 w-4.5 shrink-0" stroke={1.7} />
          </button>

          <button
            type="button"
            className={railBtnClass}
            title="MCP Connect"
            aria-label="MCP Connect"
            onClick={() => navigate("mcp")}
          >
            <IconPlugConnected className="h-4.5 w-4.5 shrink-0" stroke={1.7} />
          </button>

          <button
            type="button"
            className={`relative ${railBtnClass}`}
            title="Devices"
            aria-label="Devices"
            onClick={() => {
              setDevicesOpen(true);
              onToggleCollapse?.();
            }}
          >
            <IconDeviceDesktop className="h-4.5 w-4.5 shrink-0" stroke={1.8} />
            {selectedDevice && (
              <span
                className={`absolute right-2 top-2 h-2 w-2 rounded-full ring-2 ring-brand-surface ${
                  selectedDevice.online
                    ? "bg-emerald-400 animate-pulse"
                    : "bg-zinc-500"
                }`}
              />
            )}
          </button>
        </div>

        <button
          type="button"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-border/50 bg-brand-base/70 text-xs font-bold text-brand-glow transition-all duration-150 hover:border-brand-hover hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
          title={user?.name ? `${user.name} — Expand sidebar` : "Expand sidebar"}
          aria-label={
            user?.name ? `${user.name} — Expand sidebar` : "Expand sidebar"
          }
          onClick={onToggleCollapse}
        >
          {nameChar}
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-66 shrink-0 flex-col overflow-hidden border-r border-brand-border/40 bg-brand-surface/75 px-3 py-3 backdrop-blur-xl transition-all duration-200">
      {/* HEADER */}
      <div className="mb-4 flex h-10 shrink-0 items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand/40 bg-brand/15 shadow-[0_0_16px_rgba(167,139,250,0.18)]">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-hover shadow-[0_0_8px_rgba(196,181,253,0.9)]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[16px] font-bold tracking-tight text-white">
              Nexus
            </span>
            <span className="rounded border border-brand-border/40 bg-brand-base/60 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-brand-glow">
              v3
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className={iconBtnClass}
            title="Search"
            aria-label="Search"
            onClick={() => (onSearch ? onSearch() : navigate("search"))}
          >
            <IconSearch className="h-4.5 w-4.5 shrink-0" stroke={1.7} />
          </button>

          <button
            type="button"
            className={iconBtnClass}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            onClick={onToggleCollapse}
          >
            <IconLayoutSidebarLeftCollapse
              className="h-4.5 w-4.5 shrink-0"
              stroke={1.7}
            />
          </button>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <div className="flex shrink-0 flex-col gap-1.5">
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-xl border border-brand/35 bg-brand/15 px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_20px_rgba(0,0,0,0.25)] transition-all duration-150 hover:border-brand-hover/60 hover:bg-brand/25 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
          title="Start a new chat"
          aria-label="New chat"
          onClick={onNewChat}
        >
          <IconEdit
            className="h-4 w-4 shrink-0 text-brand-glow"
            stroke={1.9}
          />
          <span>New chat</span>
        </button>

        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-[13px] font-medium text-zinc-300 transition-all duration-150 hover:border-brand-border/30 hover:bg-brand-overlay/55 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
          title="View captured images"
          aria-label="Images"
          onClick={() => navigate("images")}
        >
          <IconPhoto className="h-4 w-4 shrink-0 text-zinc-400" stroke={1.7} />
          <span>Images</span>
        </button>

        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-[13px] font-medium text-zinc-300 transition-all duration-150 hover:border-brand-border/30 hover:bg-brand-overlay/55 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
          title="Connect external AI clients via MCP"
          aria-label="MCP Connect"
          onClick={() => navigate("mcp")}
        >
          <IconPlugConnected
            className="h-4 w-4 shrink-0 text-zinc-400"
            stroke={1.7}
          />
          <span>MCP Connect</span>
        </button>

        {/* DEVICES DROPDOWN */}
        <div className="flex flex-col">
          <button
            type="button"
            className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer ${
              devicesOpen
                ? "border-brand-border/40 bg-brand-overlay/65 text-white"
                : "border-transparent text-zinc-300 hover:border-brand-border/30 hover:bg-brand-overlay/55 hover:text-white"
            }`}
            onClick={() => setDevicesOpen(!devicesOpen)}
            aria-expanded={devicesOpen}
            aria-controls="sidebar-device-list"
            title="Toggle connected devices"
            aria-label="Devices"
          >
            <IconDeviceDesktop
              className={`h-4 w-4 shrink-0 ${
                devicesOpen ? "text-brand-hover" : "text-zinc-400"
              }`}
              stroke={1.8}
            />

            <span>Devices</span>

            <span
              className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                onlineDeviceCount > 0
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-brand-border/40 bg-brand-base/60 text-zinc-400"
              }`}
              aria-label={`${onlineDeviceCount} of ${devices.length} devices online`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  onlineDeviceCount > 0
                    ? "bg-emerald-400 animate-pulse"
                    : "bg-zinc-500"
                }`}
              />
              {onlineDeviceCount}/{devices.length}
            </span>

            <span className="ml-0.5 text-zinc-400">
              {devicesOpen ? (
                <IconChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <IconChevronDown className="h-4 w-4 shrink-0" />
              )}
            </span>
          </button>

          {devicesOpen && (
            <div className="mt-2 overflow-hidden rounded-xl border border-brand-border/40 bg-brand-base/70 p-2 shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between border-b border-brand-border/25 px-1.5 pb-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Paired PCs
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {onlineDeviceCount} live · {devices.length} total
                  </span>
                </div>
                <button
                  type="button"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-border/40 bg-brand-surface/70 text-zinc-400 transition-all duration-150 hover:border-brand/50 hover:bg-brand-overlay/70 hover:text-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
                  title="Pair new device"
                  aria-label="Add device"
                  onClick={() => navigate("add-device")}
                >
                  <IconPlus className="h-4 w-4 shrink-0" stroke={1.8} />
                </button>
              </div>

              <div
                id="sidebar-device-list"
                className="flex max-h-60 flex-col gap-1 overflow-y-auto pr-0.5"
              >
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
                  <div className="flex items-center justify-center gap-2 px-3 py-5 text-xs font-semibold text-zinc-400 animate-pulse">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
                    <span>Loading devices...</span>
                  </div>
                )}

                {!isDeviceLoading && devices.length === 0 && (
                  <div className="rounded-xl border border-dashed border-brand-border/40 bg-brand-surface/40 px-3 py-5 text-center">
                    <IconDeviceDesktop
                      className="mx-auto mb-2 h-5 w-5 shrink-0 text-zinc-500"
                      stroke={1.7}
                    />
                    <p className="text-xs font-semibold text-zinc-300">
                      No devices paired
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                      Click + to link a PC
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RECENT CHATS */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-brand-border/25 pt-4">
        <div className="mb-2 flex shrink-0 items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Recent Chats
          </span>
          {chats.length > 0 && (
            <span className="font-mono text-[10px] text-zinc-500">
              {chats.length}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-0.5 overflow-y-auto pr-1">
          {chats.map((chat) => {
            const isActive = activeChatId === chat.id;
            return (
              <button
                type="button"
                key={chat.id}
                className={`group relative flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer ${
                  isActive
                    ? "bg-brand-overlay/80 font-medium text-white"
                    : "text-zinc-400 hover:bg-brand-overlay/45 hover:text-zinc-100"
                }`}
                onClick={() => onOpenChat?.(chat.id)}
                title={chat.title}
                aria-label={chat.title}
                aria-current={isActive ? "page" : undefined}
              >
                <span
                  aria-hidden="true"
                  className={`h-3.5 w-0.5 shrink-0 rounded-full transition-colors ${
                    isActive
                      ? "bg-brand shadow-[0_0_8px_rgba(167,139,250,0.8)]"
                      : "bg-transparent group-hover:bg-brand-border"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate">{chat.title}</span>
              </button>
            );
          })}

          {chats.length === 0 && (
            <div className="mt-2 rounded-xl border border-brand-border/25 bg-brand-base/40 px-3 py-5 text-center">
              <IconMessageCircle
                className="mx-auto mb-1.5 h-4 w-4 shrink-0 text-zinc-500"
                stroke={1.7}
              />
              <p className="text-xs font-medium text-zinc-400">No chats yet</p>
              <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                Start a conversation above
              </p>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM PROFILE */}
      <div className="mt-3 shrink-0 rounded-xl border border-brand-border/30 bg-brand-base/60 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-brand-overlay text-[11px] font-bold text-brand-glow">
              {nameChar}
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] font-semibold leading-tight text-white">
                {user?.name || "Nexus User"}
              </span>
              <span className="truncate font-mono text-[10px] text-zinc-400">
                {user?.email || "Signed in"}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-border/40 bg-brand-surface/70 text-zinc-400 transition-all duration-150 hover:border-brand/50 hover:bg-brand-overlay/70 hover:text-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover cursor-pointer"
            title="Account settings"
            aria-label="Account settings"
            onClick={() => navigate("settings")}
          >
            <IconSettings className="h-4 w-4 shrink-0" stroke={1.8} />
          </button>
        </div>
      </div>
    </aside>
  );
}
