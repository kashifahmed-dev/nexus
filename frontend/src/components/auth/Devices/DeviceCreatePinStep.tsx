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
    if (val.length > 1) val = val.slice(-1);
    const newPin = [...pin];
    newPin[index] = val;
    setPin(newPin);

    // Auto-focus next box
    if (val && index < 3) {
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
    <div>
      {successMsg && (
        <div className="mb-4 p-2.5 bg-status-online/20 border border-status-online/40 rounded-xl text-xs text-status-online text-center animate-fade-in">
          {successMsg}
        </div>
      )}
      <p className="text-xs font-bold uppercase tracking-wider text-[#bdbdbd]">
        Do not Forget It
      </p>
      <p
        className={`text-lg font-bold ${errorMsg ? "text-status-offline" : "text-brand-glow"}  mb-4`}
      >
        {errorMsg ? errorMsg : "Create The Pin for the Device"}
      </p>
      {/* 4 PIN Boxes */}
      <div className="flex justify-center gap-2 sm:gap-3 mb-5">
        {[0, 1, 2, 3].map((i) => (
          <input
            key={i}
            id={`pin-${i}`}
            type="password"
            maxLength={1}
            autoComplete="off"
            autoCorrect="off"
            autoSave="off"
            value={pin[i]}
            onChange={(e) => handlePinChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="h-13 min-h-[44px] w-11 rounded-[10px] border border-[#3a3a3a] bg-[#090909] text-center text-xl font-bold text-[#f5f5f5] outline-none transition focus:border-[#d4d4d4] focus:shadow-[0_0_0_3px_rgba(255,255,255,0.08)] sm:h-14 sm:w-12 sm:text-2xl"
          />
        ))}
      </div>

      {/* Device Name + Add Device Button */}
      <div className="flex items-center gap-2 mb-4">
        <input
          type="text"
          placeholder="Device Name"
          value={deviceName}
          onChange={(e) => {
            setHasEditedName(true);
            setDeviceName(e.target.value);
          }}
          className="min-h-[44px] flex-1 rounded-[10px] border border-[#3a3a3a] bg-[#090909] px-3 py-2.5 text-xs text-[#f5f5f5] outline-none transition focus:border-[#d4d4d4] focus:shadow-[0_0_0_3px_rgba(255,255,255,0.08)]"
        />
        <button
          type="button"
          disabled={loading || pin.some((p) => !p)}
          onClick={handleAddDevice}
          className="flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#414141] bg-[#171717] px-3.5 py-2.5 text-xs font-semibold text-[#f5f5f5] transition hover:not-disabled:border-[#888] hover:not-disabled:bg-[#262626] active:not-disabled:translate-y-px disabled:cursor-not-allowed disabled:opacity-42"
        >
          {loading ? (
            <span className="w-3.5 h-3.5 border-2 border-brand-glow/30 border-t-white rounded-full animate-spin" />
          ) : (
            <IconPlus size={15} />
          )}
          <span>{loading ? "Adding..." : "Add Device"}</span>
        </button>
      </div>
    </div>
  );
};
export default CreatePinForm;
