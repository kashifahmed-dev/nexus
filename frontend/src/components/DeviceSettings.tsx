import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconDeviceDesktop,
  IconEdit,
  IconKey,
  IconLock,
  IconLockOpen,
  IconShield,
  IconTerminal2,
  IconTrash,
  IconWifi,
  IconWifiOff,
} from "@tabler/icons-react";
import { useDeviceStore } from "@/store/device.store";

const DEFAULT_TOOLS = [
  {
    id: "terminal",
    label: "Terminal Execution",
    description: "Run PowerShell commands on this PC",
    risk: "high",
  },
  {
    id: "capture_screen",
    label: "Screen Capture",
    description: "Take desktop screenshots for visual context",
    risk: "medium",
  },
  {
    id: "launch_app",
    label: "Launch Applications",
    description: "Open installed desktop apps or files",
    risk: "medium",
  },
  {
    id: "search",
    label: "File & Folder Search",
    description: "Search files across user directories",
    risk: "low",
  },
  {
    id: "search_app",
    label: "App Discovery",
    description: "Find installed executables on the machine",
    risk: "low",
  },
  {
    id: "system_info",
    label: "System Info",
    description: "Read CPU, RAM, GPU, and OS specifications",
    risk: "low",
  },
  {
    id: "tasks",
    label: "Background Tasks",
    description: "List, inspect, send input, or kill running tasks",
    risk: "medium",
  },
] as const;
const buildAllowedToolsMap = (disabledTools?: string[]) => {
  const disabledSet = new Set(disabledTools || []);
  return Object.fromEntries(
    DEFAULT_TOOLS.map((t) => [t.id, !disabledSet.has(t.id)]),
  );
};

interface DeviceSettingsProps {
  deviceId: string;
}
export default function DeviceSettings({ deviceId }: DeviceSettingsProps) {
  const router = useRouter();
  const devices = useDeviceStore((s) => s.devices);
  const isDeviceLoading = useDeviceStore((s) => s.isDeviceLoading);
  const syncDeviceList = useDeviceStore((s) => s.syncDeviceList);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);
  const device = devices.find((d) => d.id === deviceId);

  const initialName = device?.deviceName || device?.name || "Nexus Device";

  const [copied, setCopied] = useState(false);
  const [deviceName, setDeviceName] = useState(initialName);
  const [savingName, setSavingName] = useState(false);

  const [showPinForm, setShowPinForm] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  const [allowedTools, setAllowedTools] = useState<Record<string, boolean>>(
    () => buildAllowedToolsMap(device?.disabledTools),
  );
  const [savingTools, setSavingTools] = useState(false);
  const [toolsFeedback, setToolsFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const changeDevicePin = useDeviceStore((state) => state.changeDevicePin);
  const changeDeviceSettings = useDeviceStore(
    (state) => state.changeDeviceSettings,
  );
  const [nameFeedback, setNameFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);
  const [changePinAlert, setChangePinAlert] = useState("");
  const [changePinMsg, setChangePinMsg] = useState("");
  const [isChangePinError, setIsChangePinError] = useState<
    "success" | "error" | ""
  >("");

  useEffect(() => {
    if (!device) return;
    const raf = requestAnimationFrame(() => {
      setDeviceName(device.deviceName || device.name || "Nexus Device");
    });
    return () => cancelAnimationFrame(raf);
  }, [device]);

  useEffect(() => {
    if (!device) return;
    const raf = requestAnimationFrame(() => {
      setAllowedTools(buildAllowedToolsMap(device.disabledTools));
    });
    return () => cancelAnimationFrame(raf);
  }, [device]);

  const handleCopyId = () => {
    if (!device) return;
    navigator.clipboard.writeText(device.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!device) {
    if (isDeviceLoading) {
      return (
        <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-10 text-brand-glow sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 rounded-2xl border border-brand-border/50 bg-brand-surface p-10 text-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
            <p className="text-sm font-medium text-brand-glow/75">
              Loading device settings...
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-10 text-brand-glow sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border border-brand-border/50 bg-brand-surface p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-card text-brand-glow/65">
            <IconDeviceDesktop size={24} />
          </div>
          <p className="text-base font-semibold text-brand-glow">Device not found</p>
          <p className="mt-1 text-xs text-brand-glow/65">
            This device may still be syncing or may have been revoked.
          </p>
          <Link
            href="/devices"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-brand-border/60 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow transition hover:border-brand hover:text-brand-glow"
          >
            <IconArrowLeft size={15} />
            <span>Back to Devices</span>
          </Link>
        </div>
      </div>
    );
  }

  const displayName = device.deviceName || device.name || "Nexus Device";
  const isOnline = Boolean(device.online);
  const isReconnecting = !isOnline && device.status === "reconnecting";
  const isLocked = device.hasPin && !device.isUnlocked;
  const nameChanged =
    deviceName.trim().length > 0 && deviceName.trim() !== displayName;
  const enabledToolCount = Object.values(allowedTools).filter(Boolean).length;
  const savedAllowedTools = buildAllowedToolsMap(device.disabledTools);
  const toolsChanged = DEFAULT_TOOLS.some(
    (t) => Boolean(allowedTools[t.id]) !== Boolean(savedAllowedTools[t.id]),
  );

  const handleToolsSave = async () => {
    if (!toolsChanged || savingTools) return;
    setSavingTools(true);
    setToolsFeedback(null);
    const disabledTools = DEFAULT_TOOLS.filter((t) => !allowedTools[t.id]).map(
      (t) => t.id,
    );
    const res = await changeDeviceSettings(device.id, { disabledTools });
    setSavingTools(false);

    if (res.success) {
      setToolsFeedback({
        type: "success",
        msg: res.msg || "Tool permissions saved.",
      });
    } else {
      setToolsFeedback({
        type: "error",
        msg: res.msg || "Failed to save tool permissions.",
      });
    }
    setTimeout(() => setToolsFeedback(null), 2500);
  };

  const handleToolsCancel = () => {
    setAllowedTools(savedAllowedTools);
    setToolsFeedback(null);
  };
  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameChanged || savingName) return;
    setSavingName(true);
    setNameFeedback(null);
    const res = await changeDeviceSettings(device.id, {
      deviceName: deviceName.trim(),
    });
    setSavingName(false);

    if (res.success) {
      setNameFeedback({
        type: "success",
        msg: res.msg || "Device name updated.",
      });
    } else {
      setNameFeedback({
        type: "error",
        msg: res.msg || "Failed to update device name.",
      });
    }
    setTimeout(() => setNameFeedback(null), 2500);
  };

  const handlePinSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    if (newPin.length !== 4 || savingPin) return;
    setSavingPin(true);
    try {
      if (!device.isUnlocked) {
        throw new Error(
          "Device is currently Locked , Can't Reset PIN. Unlock the Device First",
        );
      }
      const res = await changeDevicePin(device.id, newPin);
      if (!res.success) {
        throw new Error(res.msg || "");
      } else {
        setChangePinAlert("Success");
        setChangePinMsg(res.msg || "Pin Changed Sucessfully");
        setIsChangePinError("success");
      }
    } catch (error: unknown) {
      setChangePinAlert("Error");
      setChangePinMsg(
        error instanceof Error
          ? error.message || "Pin doesn't change please try again"
          : "Pin doesn't change please try again",
      );
      setIsChangePinError("error");
    } finally {
      setTimeout(() => {
        setChangePinAlert("");
        setChangePinMsg("");
        setIsChangePinError("");
      }, 3000);
    }
    setSavingPin(false);
    setNewPin("");
    setShowPinForm(false);
  };

  const handleRevoke = async () => {
    if (revoking) return;
    setRevoking(true);
    const res = await apiRequest("/devices/revoke", {
      method: "POST",
      body: { deviceId: device.id },
    });
    setRevoking(false);

    if (res.success) {
      syncDeviceList(devices.filter((d) => d.id !== device.id));
      setConfirmRevoke(false);
      router.push("/devices");
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-6 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-10">
        {/* Top Back Link */}
        <Link
          href="/devices"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-brand-glow/65 transition hover:text-brand-glow"
        >
          <IconArrowLeft size={15} />
          <span>Back to Devices</span>
        </Link>

        {/* Hero Device Card */}
        <div className="relative overflow-hidden rounded-2xl border border-brand-border/50 bg-brand-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-card text-brand-glow shadow-lg shadow-purple-950/30">
                <IconDeviceDesktop size={28} stroke={1.6} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-semibold tracking-tight text-brand-glow">
                    {displayName}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isOnline
                        ? "border-status-online/30 bg-status-online/10 text-status-online"
                        : isReconnecting
                          ? "border-status-sudo/30 bg-status-sudo/10 text-status-sudo"
                          : "border-brand-glow/10 bg-brand-glow/5 text-brand-glow/65"
                    }`}
                  >
                    {isOnline ? (
                      <IconWifi size={12} />
                    ) : (
                      <IconWifiOff size={12} />
                    )}
                    {isOnline
                      ? "Online"
                      : isReconnecting
                        ? "Reconnecting"
                        : "Offline"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      device.service
                        ? "border-status-online/30 bg-status-online/10 text-status-online"
                        : "border-status-sudo/30 bg-status-sudo/10 text-status-sudo"
                    }`}
                  >
                    Service {device.service ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="mt-1 text-xs text-brand-glow/65">
                  {device.ipAddress
                    ? `IP: ${device.ipAddress}`
                    : "No active IP"}
                  {" • "}
                  {isLocked ? "PIN Locked" : "Unlocked & Ready"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setUnlockingDevice(device)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                isLocked
                  ? "border-status-offline/40 bg-status-offline/15 text-status-offline hover:bg-status-offline/25"
                  : "border-status-online/40 bg-status-online/15 text-status-online hover:bg-status-online/25"
              }`}
            >
              {isLocked ? <IconLock size={16} /> : <IconLockOpen size={16} />}
              <span>{isLocked ? "Unlock Device" : "Lock Device"}</span>
            </button>
          </div>
        </div>

        {/* Two-column General + Telemetry */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* General / Rename */}
          <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
            <div className="mb-4 flex items-center gap-2">
              <IconEdit size={16} className="text-brand-glow" />
              <h2 className="text-sm font-semibold text-brand-glow">General</h2>
            </div>

            <form onSubmit={handleRenameSubmit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5 text-xs text-brand-glow/65">
                <span>Device Name</span>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="My Workstation"
                  className="rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-2.5 text-sm text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/25"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs ${
                    nameFeedback?.type === "error"
                      ? "text-status-offline"
                      : "text-status-online"
                  }`}
                >
                  {nameFeedback?.msg ?? ""}
                </span>
                <button
                  type="submit"
                  disabled={!nameChanged || savingName}
                  className="rounded-xl border border-brand/50 bg-brand/20 px-4 py-2 text-xs font-medium text-brand-glow transition hover:bg-brand/35 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  {savingName ? "Saving..." : "Save Name"}
                </button>
              </div>
            </form>
          </section>

          {/* Security & PIN */}
          <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IconKey size={16} className="text-brand-glow" />
                <h2 className="text-sm font-semibold text-brand-glow">
                  Security & PIN
                </h2>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                  isChangePinError === "error"
                    ? "border-status-offline/40 bg-status-offline/15 text-status-offline"
                    : isChangePinError === "success"
                      ? "border-status-online/40 bg-status-online/15 text-status-online"
                      : "border-brand-border/40 bg-brand-base text-brand-glow/75"
                }`}
              >
                {changePinAlert || (device.hasPin ? "PIN Set" : "No PIN")}
              </span>
            </div>

            <p
              className={`text-xs transition-colors ${
                isChangePinError === "error"
                  ? "text-status-offline"
                  : isChangePinError === "success"
                    ? "text-status-online"
                    : "text-brand-glow/65"
              }`}
            >
              {changePinMsg ||
                "Your 4-digit PIN locks remote tool execution and private screen captures on this PC."}
            </p>

            {!showPinForm ? (
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPinForm(true)}
                  className="rounded-xl border border-brand-border/60 bg-brand-card px-3.5 py-2 text-xs font-medium text-brand-glow transition hover:border-brand hover:text-brand-glow cursor-pointer"
                >
                  {device.hasPin ? "Change PIN" : "Set PIN"}
                </button>
                <button
                  type="button"
                  onClick={() => setUnlockingDevice(device)}
                  className="rounded-xl border border-brand-border/40 px-3.5 py-2 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-overlay/50 hover:text-brand-glow cursor-pointer"
                >
                  {isLocked ? "Unlock Now" : "Lock Now"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handlePinSubmit}
                className="mt-4 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoComplete="off"
                    autoCorrect="off"
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    placeholder="Enter 4-digit PIN"
                    className="flex-1 rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-2 text-sm tracking-widest text-brand-glow outline-none transition focus:border-brand"
                  />
                  <button
                    type="submit"
                    disabled={newPin.length !== 4 || savingPin}
                    className="rounded-xl border border-brand/50 bg-brand/25 px-3.5 py-2 text-xs font-semibold text-brand-glow transition hover:bg-brand/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    {savingPin ? "Saving..." : "Save PIN"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPinForm(false);
                      setNewPin("");
                    }}
                    className="rounded-xl border border-brand-border/40 px-3 py-2 text-xs text-brand-glow/65 transition hover:text-brand-glow cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Device Information */}
        <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-brand-glow">
            Connection & Hardware Details
          </h2>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
              <span className="text-brand-glow/65">Device ID</span>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <code className="truncate font-mono text-brand-glow/90">
                  {device.id}
                </code>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="shrink-0 text-brand-glow/65 transition hover:text-brand-glow cursor-pointer"
                  title="Copy Device ID"
                >
                  {copied ? (
                    <IconCheck size={14} className="text-status-online" />
                  ) : (
                    <IconCopy size={14} />
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
              <span className="text-brand-glow/65">IP Address</span>
              <p className="mt-1.5 font-mono text-brand-glow/90">
                {device.ipAddress || "Unavailable"}
              </p>
            </div>

            <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
              <span className="text-brand-glow/65">Sudo Session</span>
              <p className="mt-1.5 text-brand-glow/90">
                {device.isUnlocked ? "Active" : "Locked"}
              </p>
            </div>

            <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
              <span className="text-brand-glow/65">Last Seen</span>
              <p className="mt-1.5 truncate text-brand-glow/90">
                {isOnline
                  ? "Active now"
                  : device.lastSeen
                    ? new Date(device.lastSeen).toLocaleString()
                    : "Offline"}
              </p>
            </div>
          </div>
        </section>

        {/* Tool Permissions (Agent & MCP Guard) */}
        <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <IconShield size={17} className="shrink-0 text-brand-glow" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-brand-glow">
                  Tool Permissions (Agent & MCP)
                </h2>
                <p className="mt-0.5 text-xs leading-4 text-brand-glow/60">
                  Control which tools Nexus Agent and MCP clients can invoke on this PC.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-brand-border/60 bg-brand-card px-3 py-1.5 text-[11px] font-semibold text-brand-glow">
              {enabledToolCount} / {DEFAULT_TOOLS.length} Enabled
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-brand-border/40 bg-brand-card">
            {DEFAULT_TOOLS.map((tool, index) => {
              const enabled = Boolean(allowedTools[tool.id]);
              const rowClass = "flex min-h-[59px] items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-brand-overlay/35";
              return (
                <div
                  key={tool.id}
                  className={index > 0 ? rowClass + " border-t border-brand-border/25" : rowClass}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <IconTerminal2 size={16} stroke={1.7} className="shrink-0 text-brand-glow/60" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs font-semibold text-brand-glow">{tool.label}</span>
                        <span
                          className={
                            "rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide " +
                            (tool.risk === "high"
                              ? "bg-status-offline/15 text-status-offline"
                              : tool.risk === "medium"
                                ? "bg-status-sudo/15 text-status-sudo"
                                : "bg-status-online/15 text-status-online")
                          }
                        >
                          {tool.risk}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-4 text-brand-glow/60">{tool.description}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-label={tool.label + " permission"}
                    aria-checked={enabled}
                    onClick={() =>
                      setAllowedTools((prev) => ({
                        ...prev,
                        [tool.id]: !prev[tool.id],
                      }))
                    }
                    title={enabled ? "Enabled — click to disable" : "Disabled — click to enable"}
                    className={
                      "relative h-6 w-[54px] shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-online/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-card " +
                      (enabled ? "bg-status-online" : "bg-brand-overlay border border-brand-border")
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={
                        "absolute top-1/2 -translate-y-1/2 text-[9px] font-bold tracking-wide " +
                        (enabled ? "left-[7px] text-brand-base" : "right-[6px] text-brand-glow/75")
                      }
                    >
                      {enabled ? "ON" : "OFF"}
                    </span>
                    <span
                      aria-hidden="true"
                      className={
                        "absolute left-0.5 top-0.5 h-5 w-5 rounded-full shadow-sm transition-transform " +
                        (enabled
                          ? "translate-x-[30px] bg-brand-base"
                          : "translate-x-0 bg-brand-glow")
                      }
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {toolsFeedback && (
            <p
              role="status"
              className={"mt-3 text-xs " + (toolsFeedback.type === "success" ? "text-status-online" : "text-status-offline")}
            >
              {toolsFeedback.msg}
            </p>
          )}

          {toolsChanged && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border/50 bg-brand-card px-4 py-3">
              <p className="text-xs text-brand-glow/75">
                You have unsaved tool permission changes.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToolsCancel}
                  disabled={savingTools}
                  className="cursor-pointer rounded-lg border border-brand-border/60 bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-glow/75 transition hover:text-brand-glow disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleToolsSave}
                  disabled={savingTools}
                  className="cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brand-base transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingTools ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}
        </section>
        {/* Danger Zone */}
        <section className="rounded-2xl border border-status-offline/30 bg-status-offline/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <IconAlertTriangle
                size={18}
                className="mt-0.5 shrink-0 text-status-offline"
              />
              <div>
                <h2 className="text-sm font-semibold text-status-offline">
                  Revoke Device
                </h2>
                <p className="mt-0.5 text-xs text-brand-glow/65">
                  Permanently unlink this PC from your Nexus account and
                  invalidate its device token.
                </p>
              </div>
            </div>

            {!confirmRevoke ? (
              <button
                type="button"
                onClick={() => setConfirmRevoke(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-4 py-2 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
              >
                <IconTrash size={15} />
                <span>Revoke Device</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRevoke(false)}
                  disabled={revoking}
                  className="rounded-xl border border-brand-border/40 px-3 py-2 text-xs text-brand-glow/75 transition hover:text-brand-glow cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRevoke}
                  disabled={revoking}
                  className="rounded-xl border border-status-offline/60 bg-status-offline/30 px-4 py-2 text-xs font-semibold text-brand-glow transition hover:bg-status-offline/45 disabled:opacity-50 cursor-pointer"
                >
                  {revoking ? "Revoking..." : "Confirm Revoke"}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
