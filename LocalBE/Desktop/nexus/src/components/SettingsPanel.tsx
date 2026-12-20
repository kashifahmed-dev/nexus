import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { NexusSettings } from '../Types';
import { useNexusStore } from '../store/useNexusStore';

type SettingsType = {
  id: keyof NexusSettings;
  label: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  nested?: boolean;
  toggle: () => void;
};

const SettingsPanel = () => {
  const fetchSettings = useNexusStore((s) => s.fetchSettings);
  const updateSettings = useNexusStore((s) => s.setSettings);
  const isConnected = useNexusStore((s) => s.isConnected);
  const isAdmin = useNexusStore((s) => s.isAdmin);

  const [autoStart, setAutoStart] = useState(true);
  const [startMinimized, setStartMinimized] = useState(true);
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(false);

  useEffect(() => {
    let active = true;
    const initSettings = async () => {
      try {
        const loaded = await fetchSettings();
        if (!active || !loaded) return;
        setAutoStart(loaded.autoStart);
        setStartMinimized(loaded.startMinimized);
        setMinimizeToTray(loaded.minimizeToTray);
        setAutoUpdate(loaded.autoUpdate);
      } catch (err) {
        console.warn('Failed to load settings:', err);
      }
    };
    void initSettings();
    return () => {
      active = false;
    };
  }, [fetchSettings]);

  const toggleSetting = (key: keyof NexusSettings) => {
    const current: NexusSettings = {
      autoStart,
      startMinimized,
      minimizeToTray,
      autoUpdate,
    };
    const next: NexusSettings = { ...current, [key]: !current[key] };

    setAutoStart(next.autoStart);
    setStartMinimized(next.startMinimized);
    setMinimizeToTray(next.minimizeToTray);
    setAutoUpdate(next.autoUpdate);
    void updateSettings(next);
  };

  const settings: SettingsType[] = [
    {
      id: 'autoStart',
      label: 'Launch on startup',
      description:
        'Start Nexus Desktop automatically when signing in to Windows',
      value: autoStart,
      toggle: () => toggleSetting('autoStart'),
    },
    {
      id: 'startMinimized',
      label: 'Start Minimized',
      description: autoStart
        ? 'Keep window tucked into the system tray on Windows login'
        : 'Enable Launch on startup to configure login tray mode',
      value: startMinimized,
      disabled: !autoStart,
      nested: true,
      toggle: () => toggleSetting('startMinimized'),
    },
    {
      id: 'minimizeToTray',
      label: 'Minimize to tray',
      description:
        'Keep Nexus running in the tray instead of quitting on close',
      value: minimizeToTray,
      toggle: () => toggleSetting('minimizeToTray'),
    },
    {
      id: 'autoUpdate',
      label: 'Auto Update',
      description: 'Automatically download companion updates when available',
      value: autoUpdate,
      toggle: () => toggleSetting('autoUpdate'),
    },
  ];

  const privilegeLabel = !isConnected
    ? 'Agent Offline'
    : isAdmin
      ? 'Administrator'
      : 'Standard User';

  return (
    <div className="nx-page flex flex-col w-full max-w-xl mx-auto select-none">
      {/* ── Panel Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-white tracking-tight">
          Settings
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Configure startup, tray, and companion behaviour
        </p>
      </div>

      {/* ── Settings Card ── */}
      <div
        className="rounded-2xl bg-brand-surface/70 border border-white/[0.08]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_40px_rgba(0,0,0,0.45)]
          backdrop-blur-xl px-5 py-1 divide-y divide-white/[0.06]"
      >
        {settings.map((s) => (
          <div
            key={s.id}
            className={`nx-control-row flex items-center justify-between py-3.5 gap-4 transition-opacity duration-200 ${
              s.nested ? 'pl-4 ml-1 border-l-2 border-brand/30' : ''
            } ${s.disabled ? 'opacity-45' : ''}`}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-100">{s.label}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{s.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={s.value}
              aria-label={s.label}
              disabled={s.disabled}
              title={s.value ? `Disable ${s.label}` : `Enable ${s.label}`}
              onClick={s.toggle}
              className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full
                transition-colors duration-200
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover ${
                  s.disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer'
                } ${
                  s.value
                    ? 'bg-brand shadow-[0_0_12px_rgba(168,85,247,0.35)]'
                    : 'bg-zinc-700/80'
                }`}
            >
              <span
                className={`nx-switch-thumb inline-block h-[18px] w-[18px] my-auto rounded-full bg-white
                  shadow-sm transition-transform duration-200 `}
              />
            </button>
          </div>
        ))}
      </div>

      {/* ── App Info Card ── */}
      <div
        className="mt-4 rounded-2xl bg-[#0b0816]/80 border border-white/[0.07]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-4"
      >
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-3">
          <Info className="w-3.5 h-3.5 text-brand-hover shrink-0" />
          System Info
        </div>
        <div className="space-y-2">
          {[
            { label: 'Version', value: 'v3.1.0' },
            { label: 'Target', value: 'Windows x64' },
            { label: 'Privilege', value: privilegeLabel },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between text-xs"
            >
              <span className="text-zinc-500">{label}</span>
              <span className="font-mono text-zinc-200">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
