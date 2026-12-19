import React from "react";
import { ClipboardList } from "lucide-react";

const ActivityPanel = () => {
  return (
    <div className="nx-page flex flex-col w-full h-full max-w-xl mx-auto select-none">
      {/* ── Panel Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-white tracking-tight">
          Activity
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Recent agent actions executed on this machine
        </p>
      </div>

      {/* ── Empty State ── */}
      <div
        className="flex-1 flex flex-col items-center justify-center rounded-2xl
          bg-brand-surface/50 border border-dashed border-white/[0.1]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] py-12 px-6 text-center space-y-3"
      >
        <div
          className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.08]
            flex items-center justify-center mx-auto"
        >
          <ClipboardList className="w-5 h-5 text-brand-glow/70 shrink-0" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-zinc-200">
            Live Activity Panel Coming soon ...
          </p>
          <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
            Commands, system checks, and remote tasks triggered from your
            dashboard will stream here.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ActivityPanel;
