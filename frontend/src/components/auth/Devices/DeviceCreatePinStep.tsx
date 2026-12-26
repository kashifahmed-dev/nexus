import { IconPlus } from "@tabler/icons-react";
import React, { useEffect, useState } from "react";

const CreatePinForm = ({
  defaultDeviceName = "",
  successMsg = "",
  onSubmit,
  errorMsg = "",
}: {
  defaultDeviceName?: string;
  successMsg?: string;
  errorMsg?: string;
  onSubmit: (pin: string, name: string) => Promise<void> | void;
}) => {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [deviceName, setDeviceName] = useState(defaultDeviceName);
  const [hasEditedName, setHasEditedName] = useState(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!hasEditedName && defaultDeviceName) {
      const raf = requestAnimationFrame(() => setDeviceName(defaultDeviceName));
      return () => cancelAnimationFrame(raf);
    }
  }, [defaultDeviceName, hasEditedName]);

  const handlePinChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean && val !== "") return;
    const digit = clean.slice(-1);
    const newPin = [...pin];
    newPin[index] = digit;
    setPin(newPin);

    if (digit && index < 3) {
      document.getElementById(`pin-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      document.getElementById(`pin-${index - 1}`)?.focus();
    }
  };

  const handleAddDevice = async () => {
    if (pin.some((p) => !p)) return;
    setLoading(true);
    await onSubmit(pin.join(""), deviceName);
    setLoading(false);
  };

  return (
    <div className="w-full">
      {successMsg && (
        <div className="mb-5 rounded-lg bg-status-online/10 px-3.5 py-2.5 text-xs text-status-online">
          {successMsg}
        </div>
      )}

      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-brand-glow/50 uppercase">
          Security · Sudo PIN
        </p>
        <p
          className={`mt-1.5 text-lg font-semibold ${
            errorMsg ? "text-status-offline" : "text-brand-glow"
          }`}
        >
          {errorMsg || "Create a 4-digit PIN for this device"}
        </p>
        <p className="mt-1 text-xs text-brand-glow/55">
          Required before running remote commands or viewing private screenshots.
        </p>
      </div>

      {/* 4 PIN Boxes */}
      <div className="mb-7 flex gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <input
            key={i}
            id={`pin-${i}`}
            type="password"
            inputMode="numeric"
            maxLength={1}
            autoComplete="off"
            autoCorrect="off"
            value={pin[i]}
            onChange={(e) => handlePinChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            aria-label={`PIN digit ${i + 1}`}
            className="h-14 w-14 rounded-xl border border-brand-glow/15 bg-brand-glow/[0.03] text-center text-2xl font-bold text-brand-glow outline-none transition focus:border-brand-glow/50 focus:bg-brand-glow/[0.06] sm:h-16 sm:w-16"
          />
        ))}
      </div>

      {/* Device Name + Add Device Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          placeholder="Device name"
          value={deviceName}
          onChange={(e) => {
            setHasEditedName(true);
            setDeviceName(e.target.value);
          }}
          className="h-11 min-w-0 flex-1 rounded-xl border border-brand-glow/12 bg-transparent px-3.5 text-sm text-brand-glow placeholder:text-brand-glow/35 outline-none transition focus:border-brand-glow/40 focus:bg-brand-glow/[0.03]"
        />
        <button
          type="button"
          disabled={loading || pin.some((p) => !p)}
          onClick={() => void handleAddDevice()}
          className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-glow px-5 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-base/30 border-t-brand-base" />
          ) : (
            <IconPlus size={15} />
          )}
          <span>{loading ? "Saving..." : "Finish Setup"}</span>
        </button>
      </div>
    </div>
  );
};

export default CreatePinForm;
