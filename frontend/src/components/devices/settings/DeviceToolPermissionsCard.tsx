"use client";

import { IconShield } from "@tabler/icons-react";
import { getToolMetaByName } from "@/components/chat/UI/toolMeta";
import { DEFAULT_TOOLS } from "./constants";

interface DeviceToolPermissionsCardProps {
  allowedTools: Record<string, boolean>;
  enabledToolCount: number;
  toolsChanged: boolean;
  savingTools: boolean;
  toolsFeedback: { type: "success" | "error"; msg: string } | null;
  onToggleTool: (toolId: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

export default function DeviceToolPermissionsCard({
  allowedTools,
  enabledToolCount,
  toolsChanged,
  savingTools,
  toolsFeedback,
  onToggleTool,
  onCancel,
  onSave,
}: DeviceToolPermissionsCardProps) {
  return (
    <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconShield size={17} className="shrink-0 text-brand-glow" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-brand-glow">
              Tool Permissions (Agent & MCP)
            </h2>
            <p className="mt-0.5 text-xs leading-4 text-brand-glow/60">
              Control which tools Nexus Agent and MCP clients can invoke on this
              PC.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-brand-border/60 bg-brand-card px-3 py-1.5 text-[11px] font-semibold text-brand-glow">
          {enabledToolCount} / {DEFAULT_TOOLS.length} Enabled
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-brand-border/40 bg-brand-card">
        {DEFAULT_TOOLS.map((tool, index) => {
          const enabled = Boolean(allowedTools[tool.id]);
          const rowClass =
            "flex min-h-[59px] items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-brand-overlay/35";
          return (
            <div
              key={tool.id}
              className={
                index > 0 ? `${rowClass} border-t border-brand-border/25` : rowClass
              }
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 text-brand-glow/60">
                  {getToolMetaByName(tool.id === "tasks" ? "task_list" : tool.id).icon}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xs font-semibold text-brand-glow">
                      {tool.label}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                        tool.risk === "high"
                          ? "bg-status-offline/15 text-status-offline"
                          : tool.risk === "medium"
                            ? "bg-status-sudo/15 text-status-sudo"
                            : "bg-status-online/15 text-status-online"
                      }`}
                    >
                      {tool.risk}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-4 text-brand-glow/60">
                    {tool.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-label={`${tool.label} permission`}
                aria-checked={enabled}
                onClick={() => onToggleTool(tool.id)}
                title={
                  enabled
                    ? "Enabled — click to disable"
                    : "Disabled — click to enable"
                }
                className={`relative h-6 w-[54px] shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-online/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-card ${
                  enabled
                    ? "bg-status-online"
                    : "bg-brand-overlay border border-brand-border"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 -translate-y-1/2 text-[9px] font-bold tracking-wide ${
                    enabled
                      ? "left-[7px] text-brand-base"
                      : "right-[6px] text-brand-glow/75"
                  }`}
                >
                  {enabled ? "ON" : "OFF"}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full shadow-sm transition-transform ${
                    enabled
                      ? "translate-x-[30px] bg-brand-base"
                      : "translate-x-0 bg-brand-glow"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {toolsFeedback && (
        <p
          role="status"
          className={`mt-3 text-xs ${
            toolsFeedback.type === "success"
              ? "text-status-online"
              : "text-status-offline"
          }`}
        >
          {toolsFeedback.msg}
        </p>
      )}

      {toolsChanged && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border/50 bg-brand-card px-4 py-3">
          <p className="text-xs text-brand-glow/75">
            You have unsaved tool permission changes.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={savingTools}
              className="cursor-pointer rounded-lg border border-brand-border/60 bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-glow/75 transition hover:text-brand-glow disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={savingTools}
              className="cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-brand-base transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingTools ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
