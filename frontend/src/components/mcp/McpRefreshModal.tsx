"use client";

import { IconAlertTriangle } from "@tabler/icons-react";

interface McpRefreshModalProps {
  refreshing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function McpRefreshModal({
  refreshing,
  onCancel,
  onConfirm,
}: McpRefreshModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-brand-border/50 bg-brand-surface p-6  space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-status-sudo/30 bg-status-sudo/10 text-status-sudo">
            <IconAlertTriangle className="h-5 w-5 shrink-0" />
          </div>
          <div>
            <h3 className="text-base font-bold text-brand-glow">
              Refresh MCP Token?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-brand-glow/65">
              Doing this will immediately disconnect all active MCP client
              connections of Nexus (Claude Desktop, Cursor, VS Code,
              Antigravity), and you will have to re-setup them with the new URL.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={refreshing}
            className="rounded-xl border border-brand-border/50 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow/75 transition hover:text-brand-glow cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={refreshing}
            className="rounded-xl bg-status-offline px-4 py-2 text-xs font-semibold text-brand-glow transition hover:bg-status-offline active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {refreshing ? "Refreshing..." : "Confirm Refresh"}
          </button>
        </div>
      </div>
    </div>
  );
}
