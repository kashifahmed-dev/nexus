"use client";
import { useCallback, useEffect, useState } from "react";
import { IconDownload } from "@tabler/icons-react";
import { NEXUS_DOWNLOAD_URL, NEXUS_VERSION } from "@/lib/downloads";
import { apiRequest } from "@/lib/api";
import { wsService } from "@/services/websocket/ws.service";
import ParingCodeForm from "./DevicePairingStep";
import CreatePinForm from "./DeviceCreatePinStep";
import { useSearchParams } from "next/navigation";
import { useDeviceStore } from "@/store/device.store";

export type DeviceSetupFormProps = {
  onComplete?: () => void;
  onCancel?: () => void;
};

export const DeviceSetupForm = ({ onComplete }: DeviceSetupFormProps) => {
  const isPinStep = useSearchParams().get("step") === "pin";
  const fetchDevices = useDeviceStore((state) => state.fetchDevices);
  const [step, setStep] = useState<"pair" | "pin">(isPinStep ? "pin" : "pair");
  const [pairingCode, setPairingCode] = useState<string>("------");
  const [countdown, setCountdown] = useState(300);
  const [deviceId, setDeviceId] = useState(
    () => useDeviceStore.getState().devices.find((d) => !d.hasPin)?.id ?? "",
  );
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [retryCooldown, setRetryCooldown] = useState(0);
  const [rateLimitMsg, setRateLimitMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [createPinErrorMsg, setCreatePinErrorMsg] = useState("");
  const [deviceName, setDeviceName] = useState(() => {
    const pendingDevice = useDeviceStore
      .getState()
      .devices.find((d) => !d.hasPin);
    return pendingDevice?.deviceName || pendingDevice?.name || "";
  });
  useEffect(() => {
    if (retryCooldown <= 0) return;
    const t = setInterval(() => setRetryCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [retryCooldown]);
  const fetchCode = useCallback(async (isRetry = true) => {
    setRateLimitMsg("");
    setErrorMsg("");
    const res = await apiRequest<{
      code: string;
      expiresIn: number;
      retryAfter?: number;
    }>("/devices/pairing-code", isRetry ? { method: "POST" } : undefined);
    if (!res.success && res.msg?.includes("fetch"))
      setErrorMsg(res.msg || "server is not reachable");
    if (res.success && res.data?.code) {
      setPairingCode(res.data.code);
      setCountdown(res.data.expiresIn || 300);
    } else if (res.data?.retryAfter) {
      setRetryCooldown(res.data.retryAfter);
      setRateLimitMsg(
        `⚠️ Please slow down and wait ${res.data.retryAfter}s before retrying.`,
      );
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    apiRequest<{
      status: string;
      deviceId?: string;
      deviceName?: string;
      code?: string;
      expiresIn?: number;
    }>("/devices/pairing-status").then(async (res) => {
      if (ignore || !res.success || !res.data) return;
      if (res.data.status === "paired" && res.data.deviceId) {
        setDeviceId(res.data.deviceId);
        setStep("pin");
        const backendName = res.data.deviceName || "";
        if (backendName) {
          setDeviceName(backendName);
        } else {
          const devices = await fetchDevices();
          if (ignore) return;
          const matched = devices?.find((d) => d.id === res.data?.deviceId);
          setDeviceName(matched?.deviceName || matched?.name || "");
        }
        setSuccessMsg(
          `✨ Device "${backendName || "PC"}" paired! Complete your PIN setup.`,
        );
      } else if (isPinStep) {
        const devices = await fetchDevices();
        if (ignore || !devices) return;
        const pendingDevice = devices.find((d) => !d.hasPin);
        if (pendingDevice) {
          setDeviceId(pendingDevice.id);
          setDeviceName(pendingDevice.deviceName || pendingDevice.name || "");
        }
      } else if (res.data.code) {
        setPairingCode(res.data.code);
        setCountdown(res.data.expiresIn || 300);
      }
    });
    return () => {
      ignore = true;
    };
  }, [isPinStep, fetchDevices]);
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  useEffect(() => {
    if (step !== "pair") return;
    const unsubscribe = wsService.on("device_paired", (msg) => {
      setDeviceId(msg.deviceId);
      setStep("pin");
      setDeviceName(msg.deviceName || "MY PC");
      setSuccessMsg(
        `✨ Companion "${msg.deviceName || "PC"}" connected! Now create your secure Sudo PIN.`,
      );
    });
    return () => {
      unsubscribe();
    };
  }, [step]);

  // Submit PIN:
  const handlePinSubmit = async (pin: string, name: string) => {
    const res = await apiRequest("/devices/pin", {
      method: "POST",
      body: { deviceId, pin, deviceName: name },
    });
    if (res.success) onComplete?.();
    if (!res.success) setCreatePinErrorMsg(res.msg || "Something went wrong");
  };

  return (
    <div className="w-full flex flex-col">
      {/* Step 1 or Step 2 */}
      {step === "pair" ? (
        <ParingCodeForm
          pairingCode={pairingCode}
          onRetry={fetchCode}
          retryCooldown={retryCooldown}
          rateLimitMsg={rateLimitMsg}
          errorMsg={errorMsg}
        />
      ) : (
        <CreatePinForm
          defaultDeviceName={deviceName}
          successMsg={successMsg}
          onSubmit={handlePinSubmit}
          errorMsg={createPinErrorMsg}
        />
      )}

      {/* Shared Bottom Download Box */}
      <div className="mt-5 flex flex-col items-center gap-2.5 rounded-[14px] border border-[#303030] bg-[#0c0c0c] p-4 text-center">
        <p className="text-xs font-semibold text-[#bdbdbd]">
          Download the Companion Software Now
        </p>
        <a
          href={NEXUS_DOWNLOAD_URL}
          download
          className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#f5f5f5] bg-[#f5f5f5] px-4 py-2 text-xs font-bold text-[#090909] transition hover:bg-[#d4d4d4]"
        >
          <IconDownload size={15} />
          <span>Nexus-Setup-{NEXUS_VERSION}</span>
        </a>
      </div>
    </div>
  );
};

export default DeviceSetupForm;
