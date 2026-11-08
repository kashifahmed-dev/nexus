import React, { useState } from "react";
import { Settings, ToggleLeft, ToggleRight } from "lucide-react";

const SettingsPanel = () => {
  const [autoStart, setAutoStart] = useState(true);
  const [minimizeToTray, setMinimizeToTray] = useState(true);

  const settings = [
    {
      id: "autoStart",
      label: "Launch on startup",
      description: "Start Nexus Agent when Windows boots",
      value: autoStart,
      toggle: () => setAutoStart((v) => !v),
    },
    {
      id: "minimizeToTray",
      label: "Minimize to tray",
      description: "Keep agent running in the system tray",
      value: minimizeToTray,
      toggle: () => setMinimizeToTray((v) => !v),
    },
  ];

  return (
    <div className="flex flex-col w-full h-full">

      {/* ── Panel Header ── */}
      <div className="mb-6">
        <h1 className="text-sm font-bold text-white uppercase tracking-wider">Settings</h1>
        <p className="text-xs text-zinc-500 mt-0.5">Configure agent behaviour</p>
      </div>

      {/* ── Settings Card ── */}
      <div className="rounded-2xl bg-brand-surface/70 border border-brand-border/40
        shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl p-5 space-y-1">

        {settings.map((s, i) => (
          <React.Fragment key={s.id}>
            <div className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-semibold text-white">{s.label}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{s.description}</p>
              </div>
              <button
                type="button"
                title={s.value ? `Disable ${s.label}` : `Enable ${s.label}`}
                onClick={s.toggle}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full
                  transition-colors duration-200
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover ${
                  s.value ? "bg-brand" : "bg-zinc-700"
                }`}
              >
                <span className={`inline-block h-5 w-5 mt-0.5 rounded-full bg-white
                  shadow-sm transition-transform duration-200 ${
                  s.value ? "translate-x-5" : "translate-x-0.5"
                }`} />
              </button>
            </div>
            {i < settings.length - 1 && (
              <div className="border-t border-brand-border/20" />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* ── App Info ── */}
      <div className="mt-3 rounded-xl bg-brand-base/60 border border-brand-border/30 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
          <Settings className="w-4 h-4 text-brand-hover shrink-0" />
          About
        </div>
        <div className="space-y-1">
          {[
            { label: "Version", value: "v3.1.0" },
            { label: "Agent", value: "Windows x64" },
            { label: "Build", value: "Production" },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">{label}</span>
              <span className="text-xs font-mono text-brand-glow">{value}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default SettingsPanel;
