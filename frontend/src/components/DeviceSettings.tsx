"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { IconArrowLeft, IconDeviceDesktop } from "@tabler/icons-react";
import { useDeviceStore } from "@/store/device.store";
import FadeIn from "@/components/ui/FadeIn";
import {
  DEFAULT_TOOLS,
  buildAllowedToolsMap,
} from "./devices/settings/constants";
import DeviceSettingsSkeleton from "./devices/settings/DeviceSettingsSkeleton";
import DeviceSettingsHero from "./devices/settings/DeviceSettingsHero";
import DeviceGeneralCard from "./devices/settings/DeviceGeneralCard";
import DeviceSecurityCard from "./devices/settings/DeviceSecurityCard";
import DeviceConnectionCard from "./devices/settings/DeviceConnectionCard";
import DeviceToolPermissionsCard from "./devices/settings/DeviceToolPermissionsCard";
import DeviceDangerZoneCard from "./devices/settings/DeviceDangerZoneCard";

interface DeviceSettingsProps {
  deviceId: string;
}

export default function DeviceSettings({ deviceId }: DeviceSettingsProps) {
  const router = useRouter();
  const devices = useDeviceStore((s) => s.devices);
  const isDeviceLoading = useDeviceStore((s) => s.isDeviceLoading);
  const syncDeviceList = useDeviceStore((s) => s.syncDeviceList);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);
  const changeDevicePin = useDeviceStore((state) => state.changeDevicePin);
  const changeDeviceSettings = useDeviceStore(
    (state) => state.changeDeviceSettings,
  );
  const device = devices.find((d) => d.id === deviceId);

  const initialName = device?.deviceName || device?.name || "Nexus Device";

  const [copied, setCopied] = useState(false);
  const [deviceName, setDeviceName] = useState(initialName);
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const [showPinForm, setShowPinForm] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [changePinAlert, setChangePinAlert] = useState("");
  const [changePinMsg, setChangePinMsg] = useState("");
  const [isChangePinError, setIsChangePinError] = useState<
    "success" | "error" | ""
  >("");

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
    if (isDeviceLoading) return <DeviceSettingsSkeleton />;

    return (
      <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-10 text-brand-glow sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border border-brand-border/50 bg-brand-surface p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-card text-brand-glow/65">
            <IconDeviceDesktop size={24} />
          </div>
          <p className="text-base font-semibold text-brand-glow">
            Device not found
          </p>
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
  const isLocked = Boolean(device.hasPin && !device.isUnlocked);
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

    setToolsFeedback(
      res.success
        ? { type: "success", msg: res.msg || "Tool permissions saved." }
        : { type: "error", msg: res.msg || "Failed to save tool permissions." },
    );
    setTimeout(() => setToolsFeedback(null), 2500);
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

    setNameFeedback(
      res.success
        ? { type: "success", msg: res.msg || "Device name updated." }
        : { type: "error", msg: res.msg || "Failed to update device name." },
    );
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
      if (!res.success) throw new Error(res.msg || "");
      setChangePinAlert("Success");
      setChangePinMsg(res.msg || "Pin Changed Sucessfully");
      setIsChangePinError("success");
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
        <Link
          href="/devices"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-brand-glow/65 transition hover:text-brand-glow"
        >
          <IconArrowLeft size={15} />
          <span>Back to Devices</span>
        </Link>

        <FadeIn y={8}>
          <DeviceSettingsHero
            device={device}
            displayName={displayName}
            isOnline={isOnline}
            isReconnecting={isReconnecting}
            isLocked={isLocked}
            onToggleLock={() => setUnlockingDevice(device)}
          />
        </FadeIn>

        <FadeIn delay={0.05} y={10}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DeviceGeneralCard
              deviceName={deviceName}
              nameChanged={nameChanged}
              savingName={savingName}
              nameFeedback={nameFeedback}
              onNameChange={setDeviceName}
              onSubmit={(e) => void handleRenameSubmit(e)}
            />
            <DeviceSecurityCard
              hasPin={Boolean(device.hasPin)}
              isLocked={isLocked}
              showPinForm={showPinForm}
              newPin={newPin}
              savingPin={savingPin}
              changePinAlert={changePinAlert}
              changePinMsg={changePinMsg}
              isChangePinError={isChangePinError}
              onShowPinForm={() => setShowPinForm(true)}
              onCancelPinForm={() => {
                setShowPinForm(false);
                setNewPin("");
              }}
              onNewPinChange={setNewPin}
              onPinSubmit={(e) => void handlePinSubmit(e)}
              onToggleLock={() => setUnlockingDevice(device)}
            />
          </div>
        </FadeIn>

        <FadeIn delay={0.08} y={10}>
          <DeviceConnectionCard
            device={device}
            isOnline={isOnline}
            copied={copied}
            onCopyId={handleCopyId}
          />
        </FadeIn>

        <FadeIn delay={0.11} y={10}>
          <DeviceToolPermissionsCard
            allowedTools={allowedTools}
            enabledToolCount={enabledToolCount}
            toolsChanged={toolsChanged}
            savingTools={savingTools}
            toolsFeedback={toolsFeedback}
            onToggleTool={(toolId) =>
              setAllowedTools((prev) => ({
                ...prev,
                [toolId]: !prev[toolId],
              }))
            }
            onCancel={() => {
              setAllowedTools(savedAllowedTools);
              setToolsFeedback(null);
            }}
            onSave={() => void handleToolsSave()}
          />
        </FadeIn>

        <FadeIn delay={0.14} y={10}>
          <DeviceDangerZoneCard
            deviceName={displayName}
            confirmRevoke={confirmRevoke}
            revoking={revoking}
            onOpenConfirm={() => setConfirmRevoke(true)}
            onCloseConfirm={() => setConfirmRevoke(false)}
            onConfirmRevoke={() => void handleRevoke()}
          />
        </FadeIn>
      </div>
    </div>
  );
}
