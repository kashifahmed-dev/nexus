import { IconPlus } from "@tabler/icons-react";
import React, { useState } from "react";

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
  const [loading, setLoading] = useState<boolean>(false);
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
      <p className="text-xs text-pink-400 font-bold uppercase tracking-wider">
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
            className="w-11 h-13 sm:w-12 sm:h-14 bg-brand-glow/10 border border-brand-glow/20 rounded-xl text-center text-xl sm:text-2xl font-bold text-brand-glow outline-none focus:border-purple-300 transition"
          />
        ))}
      </div>

      {/* Device Name + Add Device Button */}
      <div className="flex items-center gap-2 mb-4">
        <input
          type="text"
          placeholder="Device Name"
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          className="flex-1 bg-brand-base/30 border border-brand-glow/15 rounded-xl px-3 py-2.5 text-xs text-brand-glow outline-none focus:border-purple-300 transition"
        />
        <button
          type="button"
          disabled={loading || pin.some((p) => !p)}
          onClick={handleAddDevice}
          className="bg-brand-base/40 hover:bg-purple-600/50 border border-brand-glow/15 text-brand-glow px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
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
