import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Info } from 'lucide-react';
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

  const [autoStart, setAutoStart] = useState(true);
  const [startMinimized, setStartMinimized] = useState(true);
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [mutedUntil, setMutedUntil] = useState<number | null>(null);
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
        setMutedUntil(loaded.mutedUntil ?? null);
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

  const setSnooze = (ms: number | null) => {
    const nextUntil = ms === null ? null : Date.now() + ms;
    setMutedUntil(nextUntil);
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

      {/* ── Notifications Card ── */}
      <div
        className="mt-4 rounded-2xl bg-brand-surface/70 border border-white/[0.08]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_40px_rgba(0,0,0,0.45)]
          backdrop-blur-xl px-5 py-1 divide-y divide-white/[0.06]"
      >
        <div className="flex items-center justify-between py-3.5 gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {notificationsEnabled && !(mutedUntil && mutedUntil > Date.now()) ? (
                <Bell className="w-3.5 h-3.5 text-brand-hover shrink-0" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              )}
              <p className="text-sm font-medium text-zinc-100">Notifications</p>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {mutedUntil && mutedUntil > Date.now()
                ? `Snoozed (${formatRemaining(mutedUntil)})`
                : 'Control desktop pop-up alerts per tool'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label="Notifications"
            onClick={toggleNotificationsMaster}
            className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full cursor-pointer
              transition-colors duration-200
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover ${
                notificationsEnabled
                  ? 'bg-brand shadow-[0_0_12px_rgba(168,85,247,0.35)]'
                  : 'bg-zinc-700/80'
              }`}
          >
            <span
              className="nx-switch-thumb inline-block h-[18px] w-[18px] my-auto rounded-full bg-white shadow-sm transition-transform duration-200"
            />
          </button>
        </div>

        {/* Snooze Timer */}
        <div className={`py-3.5 transition-opacity ${!notificationsEnabled ? 'opacity-45 pointer-events-none' : ''}`}>
          <p className="text-xs font-medium text-zinc-300 mb-2">
            Mute notifications timer
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SNOOZE_PRESETS.map((preset) => {
              const isOffActive =
                preset.ms === null && !(mutedUntil && mutedUntil > Date.now());
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSnooze(preset.ms)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    isOffActive
                      ? 'border-brand/60 bg-brand/20 text-white'
                      : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-tool toggles */}
        {NOTIFICATION_TOOL_ITEMS.map((item) => {
          const enabled = notificationsEnabled && notificationTools[item.key];
          return (
            <div
              key={item.key}
              className={`nx-control-row flex items-center justify-between py-3 gap-4 pl-4 ml-1 border-l-2 border-brand/30 transition-opacity ${
                !notificationsEnabled ? 'opacity-45' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200">{item.label}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{item.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={`${item.label} notifications`}
                disabled={!notificationsEnabled}
                onClick={() => toggleNotificationTool(item.key)}
                className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full
                  transition-colors duration-200
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover ${
                    !notificationsEnabled
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer'
                  } ${
                    enabled
                      ? 'bg-brand shadow-[0_0_12px_rgba(168,85,247,0.35)]'
                      : 'bg-zinc-700/80'
                  }`}
              >
                <span
                  className="nx-switch-thumb inline-block h-[18px] w-[18px] my-auto rounded-full bg-white shadow-sm transition-transform duration-200"
                />
              </button>
            </div>
          );
        })}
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
            { label: 'Version', value: version },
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
