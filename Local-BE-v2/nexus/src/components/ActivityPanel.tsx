import React from "react";
import { ClipboardList } from "lucide-react";

const ActivityPanel = () => {
  return (
    <div className="flex flex-col w-full h-full">

      {/* ── Panel Header ── */}
      <div className="mb-6">
        <h1 className="text-sm font-bold text-white uppercase tracking-wider">Activity</h1>
        <p className="text-xs text-zinc-500 mt-0.5">Recent agent actions on this machine</p>
      </div>

      {/* ── Empty State ── */}
      <div className="flex-1 flex flex-col items-center justify-center rounded-2xl
        bg-brand-base/40 border border-brand-border/30 py-10 px-4 text-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-brand-surface border border-brand-border/40
          flex items-center justify-center mx-auto">
          <ClipboardList className="w-5 h-5 text-zinc-500 shrink-0" />
        </div>
        <p className="text-sm font-semibold text-zinc-400">No activity yet</p>
        <p className="text-xs text-zinc-600 font-mono max-w-[180px]">
          AI actions on your PC will appear here
        </p>
      </div>

    </div>
  );
};

export default ActivityPanel;
