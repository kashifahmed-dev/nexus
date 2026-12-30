import React from 'react';
import {
  Laptop,
  ArrowUpRight,
  Play,
  Loader2,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  Shield,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useNexusStore } from '../store/useNexusStore';

const TOTAL_TOOLS = 11;

const formatLockRemaining = (expiresAt: number | null, remainingSeconds: number): string => {
  const secs = expiresAt
    ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
    : Math.max(0, Math.floor(remainingSeconds));
  if (secs <= 0) return '';
  const mins = Math.ceil(secs / 60);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m left` : `${hrs}h left`;
};

const Paired = () => {
  const deviceName = useNexusStore((s) => s.deviceName);
  const isCloudConnected = useNexusStore((s) => s.isCloudConnected);
  const isConnected = useNexusStore((s) => s.isConnected);
  const isServiceEnabled = useNexusStore((s) => s.isServiceEnabled);
  const isTogglingService = useNexusStore((s) => s.isTogglingService);
  const isServiceCooldown = useNexusStore((s) => s.isServiceCooldown);
  const toggleService = useNexusStore((s) => s.toggleService);
  const sudoStatus = useNexusStore((s) => s.sudoStatus);
  const lockDevice = useNexusStore((s) => s.lockDevice);
  const isLockingDevice = useNexusStore((s) => s.isLockingDevice);
  const disabledTools = useNexusStore((s) => s.disabledTools);
  const isAdmin = useNexusStore((s) => s.isAdmin);
  const startAgent = useNexusStore((s) => s.startAgent);
  const isStartingAgent = useNexusStore((s) => s.isStartingAgent);
  const version = useNexusStore((s) => s.version);

  const isToggleDisabled = !isConnected || isTogglingService || isServiceCooldown;
  const isUnlocked = Boolean(sudoStatus?.isUnlocked);
  const lockRemaining = isUnlocked
    ? formatLockRemaining(sudoStatus.expiresAt, sudoStatus.remainingSeconds)
    : '';
  const enabledCount = Math.max(0, TOTAL_TOOLS - disabledTools.length);
  const enabledPct = Math.round((enabledCount / TOTAL_TOOLS) * 100);

  const hero = !isConnected
    ? {
        title: 'Agent is offline.',
        subtitle: 'Start the background service to reconnect this PC with Nexus.',
        stateLabel: 'Offline',
        pill: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
        bar: 'bg-rose-500',
        barPct: 0,
      }
    : !isServiceEnabled
      ? {
          title: 'Standing by.',
          subtitle: 'Command execution is paused. Toggle it back on whenever you are ready.',
          stateLabel: 'Paused',
          pill: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/25',
          bar: 'bg-zinc-500',
          barPct: 35,
        }
      : isCloudConnected
        ? {
            title: 'Ready to assist.',
            subtitle: 'This PC is linked with Nexus and silently waiting for commands.',
            stateLabel: 'Looking good',
            pill: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
            bar: 'bg-zinc-100',
            barPct: enabledPct,
          }
        : {
            title: 'Connecting to Nexus.',
            subtitle: 'The local agent is running and establishing a secure cloud link.',
            stateLabel: 'Connecting',
            pill: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
            bar: 'bg-amber-400',
            barPct: 60,
          };

  return (
    <div className="nx-page flex flex-col justify-center flex-1 w-full max-w-[680px] mx-auto py-4 select-none">
      {/* ── Bold Minimal Hero Headline ── */}
      <div className="mb-7">
        <h1 className="text-[38px] leading-[1.1] font-bold tracking-tight text-white">
          {hero.title}
        </h1>
        <p className="text-[14px] text-zinc-400 mt-2.5">
          {hero.subtitle}
        </p>
      </div>

      {/* ── Primary Host Card (Roomy-style) ── */}
      <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/[0.07] flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5 text-zinc-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-white truncate">
                {deviceName || 'Nexus Desktop'}
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Windows x64 · Agent {version}
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-[11px] font-medium border shrink-0 ${hero.pill}`}
          >
            {hero.stateLabel}
          </span>
        </div>

        {/* Big Headline Metric + Service Toggle */}
        <div className="flex items-end justify-between gap-4 mt-7">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[34px] leading-none font-bold tracking-tight text-white">
              {enabledCount} / {TOTAL_TOOLS}
            </span>
            <span className="text-sm text-zinc-400">
              tools enabled on this PC
            </span>
          </div>

          <div className="flex items-center gap-2.5 pb-1 shrink-0">
            <span className="text-xs text-zinc-400">
              {isTogglingService
                ? 'Updating...'
                : isServiceEnabled
                  ? 'Service on'
                  : 'Paused'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isServiceEnabled}
              aria-label="Toggle Nexus background service"
              disabled={isToggleDisabled}
              onClick={toggleService}
              className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                isToggleDisabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              } ${isServiceEnabled ? 'bg-emerald-500' : 'bg-zinc-700'}`}
            >
              <span className="nx-switch-thumb inline-block h-[18px] w-[18px] my-auto rounded-full bg-white shadow-sm transition-transform duration-200" />
            </button>
          </div>
        </div>

        {/* Clean Horizontal Status Bar */}
        <div className="mt-4 h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${hero.bar}`}
            style={{ width: `${hero.barPct}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-500">
          <span>
            {disabledTools.length === 0
              ? 'All permissions active'
              : `Disabled: ${disabledTools.join(', ')}`}
          </span>
          <span>{hero.barPct}% ready</span>
        </div>
      </div>

      {/* ── 4 Compact Status Sub-Cards ── */}
      <div className="grid grid-cols-4 gap-3 mt-3.5">
        {/* Cloud Sync */}
        <div className="rounded-xl bg-[#18181b] border border-white/[0.07] hover:border-white/[0.13] transition-colors px-4 py-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Cloud
            </span>
            <span
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                !isConnected
                  ? 'bg-rose-500/10 text-rose-400'
                  : isCloudConnected
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-amber-500/10 text-amber-300'
              }`}
            >
              {isCloudConnected && isConnected ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-zinc-100 leading-tight truncate">
              {!isConnected
                ? 'Offline'
                : isCloudConnected
                  ? 'Connected'
                  : 'Reconnecting'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {!isConnected
                ? 'No link'
                : isCloudConnected
                  ? 'WebSocket live'
                  : 'Retrying'}
            </p>
          </div>
        </div>

        {/* Session Lock */}
        <div className="rounded-xl bg-[#18181b] border border-white/[0.07] hover:border-white/[0.13] transition-colors px-4 py-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Session
            </span>
            <span
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                isUnlocked
                  ? 'bg-amber-500/10 text-amber-300'
                  : 'bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {isUnlocked ? (
                <Unlock className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-zinc-100 leading-tight truncate">
              {isUnlocked ? 'Unlocked' : 'Locked'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {isUnlocked ? lockRemaining || 'Sudo active' : 'PIN protected'}
            </p>
          </div>
        </div>

        {/* Permissions */}
        <div className="rounded-xl bg-[#18181b] border border-white/[0.07] hover:border-white/[0.13] transition-colors px-4 py-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Tools
            </span>
            <span
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                disabledTools.length === 0
                  ? 'bg-white/[0.06] text-zinc-300'
                  : 'bg-amber-500/10 text-amber-300'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-zinc-100 leading-tight truncate">
              {enabledCount} / {TOTAL_TOOLS} on
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {disabledTools.length === 0
                ? 'All active'
                : `${disabledTools.length} disabled`}
            </p>
          </div>
        </div>

        {/* Privilege Mode */}
        <div className="rounded-xl bg-[#18181b] border border-white/[0.07] hover:border-white/[0.13] transition-colors px-4 py-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Mode
            </span>
            <span
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                !isConnected
                  ? 'bg-white/[0.05] text-zinc-500'
                  : isAdmin
                    ? 'bg-brand/15 text-brand-glow'
                    : 'bg-amber-500/10 text-amber-300'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5" />
              )}
            </span>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-zinc-100 leading-tight truncate">
              {!isConnected ? 'Unknown' : isAdmin ? 'Admin' : 'Standard'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {!isConnected
                ? 'Agent off'
                : isAdmin
                  ? 'Elevated'
                  : 'User level'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Action Row ── */}
      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {!isConnected ? (
            <button
              type="button"
              disabled={isStartingAgent}
              onClick={() => void startAgent()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/[0.12] text-zinc-100 text-xs font-medium hover:bg-white/[0.13] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {isStartingAgent ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Agent</span>
                </>
              )}
            </button>
          ) : isUnlocked ? (
            <button
              type="button"
              disabled={isLockingDevice}
              onClick={() => void lockDevice()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/[0.12] text-zinc-100 text-xs font-medium hover:bg-white/[0.13] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {isLockingDevice ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>Lock Session</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => window.open('https://nexuspcai.vercel.app', '_blank')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/[0.12] text-zinc-100 text-xs font-medium hover:bg-white/[0.13] transition-colors cursor-pointer shrink-0"
            >
              <span>Open Dashboard</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
            </button>
          )}

          <p className="text-xs text-zinc-500">
            {!isConnected
              ? 'Launches the local companion quietly in the background.'
              : isUnlocked
                ? 'Clears sudo access and requires your PIN again.'
                : 'Chat, run tasks, and manage tools on the web.'}
          </p>
        </div>
      </div>

      {/* ── Quiet Footer Meta Lines ── */}
      <div className="mt-5 flex items-center justify-between gap-3 text-xs text-zinc-500">
        <span>
          {isUnlocked
            ? `Unlocked on this PC${lockRemaining ? ` · ${lockRemaining}` : ''}`
            : `Nexus ${version} · Running quietly in your system tray`}
        </span>

        <button
          type="button"
          onClick={() =>
            window.open(
              sudoStatus?.deviceId
                ? `https://nexuspcai.vercel.app/devices/${sudoStatus.deviceId}`
                : 'https://nexuspcai.vercel.app/devices',
              '_blank',
            )
          }
          className="text-zinc-400 hover:text-zinc-100 underline underline-offset-2 transition-colors cursor-pointer shrink-0"
        >
          Device settings
        </button>
      </div>
    </div>
  );
};

export default Paired;
