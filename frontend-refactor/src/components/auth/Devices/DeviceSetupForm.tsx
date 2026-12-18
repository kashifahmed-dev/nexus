"use client";
import { useCallback, useEffect, useState } from "react";
import { IconDownload } from "@tabler/icons-react";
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
  const [step, setStep] = useState<"pair" | "pin">(
    useSearchParams().get("step") === "pin" ? "pin" : "pair",
  );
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
    }>("/devices/pairing-status").then((res) => {
      if (ignore || !res.success || !res.data) return;

      if (res.data.status === "paired" && res.data.deviceId) {
        setDeviceId(res.data.deviceId);
        setStep("pin");
        setSuccessMsg(
          `✨ Device "${res.data.deviceName || "PC"}" paired! Complete your PIN setup.`,
        );
      } else if (res.data.code) {
        setPairingCode(res.data.code);
        setCountdown(res.data.expiresIn || 300);
      }
    });
    return () => {
      ignore = true;
    };
  }, []);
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
          defaultDeviceName="Nexus PC"
          successMsg={successMsg}
          onSubmit={handlePinSubmit}
          errorMsg={createPinErrorMsg}
        />
      )}

      {/* Shared Bottom Download Box */}
      <div className="bg-brand-base/30 border border-brand-glow/10 rounded-2xl p-4 flex flex-col items-center gap-2.5 mt-5 text-center">
        <p className="text-xs font-semibold text-purple-200/90">
          Download the Companion Software Now
        </p>
        <a
          href="/downloads/Nexus-Setup-v3.0.0.exe"
          download
          className="bg-linear-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-brand-glow text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-lg shadow-purple-950 transition cursor-pointer"
        >
          <IconDownload size={15} />
          <span>Nexus-Setup-v3.0.0</span>
        </a>
      </div>
    </div>
  );
};

export default DeviceSetupForm;
