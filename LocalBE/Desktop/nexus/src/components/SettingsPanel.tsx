import React, { useEffect, useState } from 'react';
import { AlertCircle, Bell, BellOff, Clock, Info, LogOut } from 'lucide-react';
import { NexusSettings, NotificationToolKey } from '../Types';
import { useNexusStore } from '../store/useNexusStore';

const NOTIFICATION_TOOL_ITEMS: {
  key: NotificationToolKey;
  label: string;
  description: string;
}[] = [
  { key: 'terminal', label: 'Terminal Commands', description: 'Shell commands executed by Nexus' },
  { key: 'capture_screen', label: 'Screen Capture', description: 'When a desktop screenshot is taken' },
  { key: 'launch_app', label: 'Launch App', description: 'When an application is launched' },
  { key: 'errors', label: 'Critical Errors', description: 'Companion errors and failures' },
  { key: 'general', label: 'General Alerts', description: 'Other status notifications from Nexus' },
];

const SNOOZE_PRESETS: { label: string; ms: number | null }[] = [
  { label: 'Off', ms: null },
  { label: '15m', ms: 15 * 60 * 1000 },
  { label: '1h', ms: 60 * 60 * 1000 },
  { label: '2h', ms: 2 * 60 * 60 * 1000 },
  { label: '24h', ms: 24 * 60 * 60 * 1000 },
];

const DEFAULT_NOTIF_TOOLS: Record<NotificationToolKey, boolean> = {
  terminal: true,
  capture_screen: true,
  launch_app: true,
  errors: true,
  general: true,
};

const formatRemaining = (mutedUntil: number): string => {
  const diffMs = mutedUntil - Date.now();
  if (diffMs <= 0) return '';
  const mins = Math.ceil(diffMs / 60000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m left` : `${hrs}h left`;
};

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
  const version = useNexusStore((s) => s.version);
  const isPaired = useNexusStore((s) => s.isPaired);
  const unpair = useNexusStore((s) => s.unpair);

  const [isUnpairing, setIsUnpairing] = useState(false);
  const [unpairError, setUnpairError] = useState<string | null>(null);

  const handleUnpair = async () => {
    setIsUnpairing(true);
    setUnpairError(null);
    try {
      const result = await unpair();
      if (!result.success) {
        setUnpairError(result.error || 'Failed to unpair device');
      }
    } finally {
      setIsUnpairing(false);
    }
  };

  const [autoStart, setAutoStart] = useState(true);
  const [startMinimized, setStartMinimized] = useState(true);
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [mutedUntil, setMutedUntil] = useState<number | null>(null);
  const [activeSnooze, setActiveSnooze] = useState<string>('Off');
  const [notificationTools, setNotificationTools] =
    useState<Record<NotificationToolKey, boolean>>(DEFAULT_NOTIF_TOOLS);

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
        setNotificationsEnabled(loaded.notificationsEnabled ?? true);
        const loadedMuted = loaded.mutedUntil ?? null;
        setMutedUntil(loadedMuted);
        if (loadedMuted && loadedMuted > Date.now()) {
          const remaining = loadedMuted - Date.now();
          const closest = SNOOZE_PRESETS.filter((p) => p.ms !== null).reduce((prev, curr) =>
            Math.abs((curr.ms ?? 0) - remaining) < Math.abs((prev.ms ?? 0) - remaining) ? curr : prev,
          );
          setActiveSnooze(closest.label);
        } else {
          setActiveSnooze('Off');
        }
        setNotificationTools({
          ...DEFAULT_NOTIF_TOOLS,
          ...loaded.notificationTools,
        });
      } catch (err) {
        console.warn('Failed to load settings:', err);
      }
    };
    void initSettings();
    return () => {
      active = false;
    };
  }, [fetchSettings]);

  const buildCurrentSettings = (
    overrides?: Partial<NexusSettings>,
  ): NexusSettings => ({
    autoStart,
    startMinimized,
    minimizeToTray,
    autoUpdate,
    notificationsEnabled,
    mutedUntil,
    notificationTools,
    ...overrides,
  });

  const toggleSetting = (key: 'autoStart' | 'startMinimized' | 'minimizeToTray' | 'autoUpdate') => {
    const current = buildCurrentSettings();
    const next = buildCurrentSettings({ [key]: !current[key] });

    setAutoStart(next.autoStart);
    setStartMinimized(next.startMinimized);
    setMinimizeToTray(next.minimizeToTray);
    setAutoUpdate(next.autoUpdate);
    void updateSettings(next);
  };

  const toggleNotificationsMaster = () => {
    const nextVal = !notificationsEnabled;
    setNotificationsEnabled(nextVal);
    void updateSettings(buildCurrentSettings({ notificationsEnabled: nextVal }));
  };

  const setSnooze = (label: string, ms: number | null) => {
    const nextUntil = ms === null ? null : Date.now() + ms;
    setMutedUntil(nextUntil);
    setActiveSnooze(label);
    void updateSettings(buildCurrentSettings({ mutedUntil: nextUntil }));
  };

  const toggleNotificationTool = (key: NotificationToolKey) => {
    const nextTools = {
      ...notificationTools,
      [key]: !notificationTools[key],
    };
    setNotificationTools(nextTools);
    void updateSettings(buildCurrentSettings({ notificationTools: nextTools }));
  };

  const settings: SettingsType[] = [
    {
      id: 'autoStart',
      label: 'Launch on startup',
      description: 'Start Nexus automatically when signing in to Windows',
      value: autoStart,
      toggle: () => toggleSetting('autoStart'),
    },
    {
      id: 'startMinimized',
      label: 'Start minimized',
      description: autoStart
        ? 'Keep window tucked into the system tray on login'
        : 'Enable Launch on startup to configure login tray mode',
      value: startMinimized,
      disabled: !autoStart,
      nested: true,
      toggle: () => toggleSetting('startMinimized'),
    },
    {
      id: 'minimizeToTray',
      label: 'Minimize to tray',
      description: 'Keep Nexus running in the tray instead of quitting on close',
      value: minimizeToTray,
      toggle: () => toggleSetting('minimizeToTray'),
    },
    {
      id: 'autoUpdate',
      label: 'Auto update',
      description: 'Automatically download companion updates when available',
      value: autoUpdate,
      toggle: () => toggleSetting('autoUpdate'),
    },
  ];

  const isSnoozed = Boolean(mutedUntil && mutedUntil > Date.now());
  const privilegeLabel = !isConnected
    ? 'Agent Offline'
    : isAdmin
      ? 'Administrator'
      : 'Standard User';

  return (
    <div className="nx-page flex flex-col w-full max-w-[680px] mx-auto pb-8 select-none">
      {/* ── Clean Native Header ── */}
      <div className="mb-6 pt-2">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-white">
          Settings
        </h1>
        <p className="text-[13px] text-zinc-400 mt-1.5">
          Configure startup, notifications, and how Nexus runs in the background.
        </p>
      </div>

      {/* ── General Section ── */}
      <section className="mb-6">
        <h2 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-1 mb-2.5">
          General
        </h2>
        <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
          {settings.map((s) => (
            <div
              key={s.id}
              className={`nx-control-row flex items-center justify-between px-5 py-3.5 gap-4 transition-opacity duration-150 ${
                s.nested ? 'pl-9 bg-white/[0.015]' : ''
              } ${s.disabled ? 'opacity-45' : ''}`}
            >
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-zinc-100">{s.label}</p>
                <p className="text-[12px] text-zinc-500 mt-0.5">{s.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={s.value}
                aria-label={s.label}
                disabled={s.disabled}
                title={s.value ? `Disable ${s.label}` : `Enable ${s.label}`}
                onClick={s.toggle}
                className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full ${
                  s.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <span className="nx-switch-thumb" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── Notifications Section ── */}
      <section className="mb-6">
        <h2 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-1 mb-2.5">
          Notifications
        </h2>
        <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
          {/* Master Toggle */}
          <div className="flex items-center justify-between px-5 py-3.5 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  notificationsEnabled && !isSnoozed
                    ? 'bg-white/[0.06] text-zinc-200'
                    : 'bg-white/[0.04] text-zinc-500'
                }`}
              >
                {notificationsEnabled && !isSnoozed ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-zinc-100">
                  Desktop notifications
                </p>
                <p className="text-[12px] text-zinc-500 mt-0.5">
                  {isSnoozed && mutedUntil
                    ? `Snoozed · ${formatRemaining(mutedUntil)}`
                    : 'Show native Windows alerts for Nexus activity'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Desktop notifications"
              onClick={toggleNotificationsMaster}
              className="nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full cursor-pointer"
            >
              <span className="nx-switch-thumb" />
            </button>
          </div>

          {/* Snooze Presets */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-opacity ${
              !notificationsEnabled ? 'opacity-45 pointer-events-none' : ''
            }`}
          >
            <div className="flex items-center gap-2 text-[12px] text-zinc-400">
              <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span>Snooze alerts</span>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.06]">
              {SNOOZE_PRESETS.map((preset) => {
                const isActive =
                  preset.ms === null
                    ? !isSnoozed
                    : isSnoozed && activeSnooze === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSnooze(preset.label, preset.ms)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isActive
                        ? 'bg-white text-[#111113]'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-tool Toggles */}
          {NOTIFICATION_TOOL_ITEMS.map((item) => {
            const enabled = notificationsEnabled && notificationTools[item.key];
            return (
              <div
                key={item.key}
                className={`nx-control-row flex items-center justify-between px-5 py-3 pl-9 gap-4 bg-white/[0.015] transition-opacity ${
                  !notificationsEnabled ? 'opacity-45' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-zinc-200">{item.label}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{item.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`${item.label} notifications`}
                  disabled={!notificationsEnabled}
                  onClick={() => toggleNotificationTool(item.key)}
                  className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full ${
                    !notificationsEnabled
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer'
                  }`}
                >
                  <span className="nx-switch-thumb" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── System Section ── */}
      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-1 mb-2.5">
          System
        </h2>
        <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-400 mb-3">
            <Info className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>About this companion</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Version', value: version },
              { label: 'Platform', value: 'Windows x64' },
              { label: 'Privilege', value: privilegeLabel },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5"
              >
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  {label}
                </p>
                <p className="text-[12px] font-mono text-zinc-200 mt-1 truncate">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Unpair Device Section ── */}
      {isPaired && (
        <section className="mt-6">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-1 mb-2.5">
            Device
          </h2>
          <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] px-5 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-zinc-100">
                Unpair this device
              </p>
              <p className="text-[12px] text-zinc-500 mt-0.5">
                Disconnect this PC from your Nexus account and clear its pairing token.
              </p>
            </div>
            <button
              type="button"
              disabled={isUnpairing || !isConnected}
              onClick={handleUnpair}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-300 hover:bg-rose-500/20 hover:border-rose-500/40 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isUnpairing ? 'Unpairing...' : 'Unpair'}</span>
            </button>
          </div>
          {unpairError && (
            <div className="mt-3 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{unpairError}</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default SettingsPanel;
