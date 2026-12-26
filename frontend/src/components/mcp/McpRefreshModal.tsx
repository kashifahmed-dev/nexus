"use client";

import ConfirmModal from "@/components/ui/ConfirmModal";

interface McpRefreshModalProps {
  open: boolean;
  refreshing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function McpRefreshModal({
  open,
  refreshing,
  onCancel,
  onConfirm,
}: McpRefreshModalProps) {
  return (
    <ConfirmModal
      open={open}
      title="Refresh MCP Token?"
      description="Doing this will immediately disconnect all active MCP client connections of Nexus (Claude Desktop, Cursor, VS Code, Antigravity), and you will have to re-setup them with the new URL."
      confirmLabel="Confirm Refresh"
      pendingLabel="Refreshing..."
      pending={refreshing}
      tone="warning"
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
