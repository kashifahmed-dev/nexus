// ---------------------------------------------------------------------------
// Companion Device Inbound Payloads (Windows Companion -> Server)
// Handled by `Helpers.ts` during handshake, or by `LocalBackend.ts` once connected.
// ---------------------------------------------------------------------------

import { DeviceStatusData } from "../../auth/sudo.service.js";

/**
 * Initial pairing request sent by an unlinked Windows Companion PC using a 6-digit OTP code.
 * Handled by `Helpers.ts:registerDevice`.
 */
export interface WSDevicePairingInitPayload {
  type: "PairingInit";
  code: string;
  deviceName: string;
  ipAddress?: string;
  isService?: boolean;
}

/**
 * Re-authentication payload presenting a persistent device JWT token.
 * Handled by `Helpers.ts:AuthenticateDevice`.
 */
export interface WSDeviceAuthPayload {
  type: "auth";
  token: string;
  service?: boolean;
  ipAddress?: string;
}

/**
 * Periodic heartbeat frame emitted by companion devices to indicate liveness.
 * Responded to in `LocalBackend.ts` with a `pong` frame and updates `lastSeenAt`.
 */
export interface WSDevicePingPayload {
  type: "ping";
  service?: boolean;
}

/**
 * Presence update frame emitted by companion devices when IP or service mode shifts.
 * Handled in `LocalBackend.ts` to sync `ClientDeviceSession` and broadcast to user tabs.
 */
export interface WSDeviceStatusUpdatePayload {
  type: "device_status";
  ipAddress?: string;
  service?: boolean;
}

/**
 * Synchronous RPC response payload returning tool execution data.
 * Handled in `LocalBackend.ts` to resolve matching `pendingRequest` entries.
 */
export interface WSDeviceCmdResponsePayload {
  type: "cmd_response";
  requestId: string;
  cmdResponse: any;
}

/**
 * Streaming terminal stdout/stderr chunk pushed by active ConPTY processes.
 * Handled in `LocalBackend.ts` and forwarded live to the user's browser tabs.
 */
export interface WSDeviceCmdChunkPayload {
  type: "cmd_chunk";
  taskId: string;
  chunk: string;
}

/**
 * Termination frame emitted when a ConPTY terminal task or daemon finishes.
 * Handled in `LocalBackend.ts` to resolve `WebSocketService.pendingTasks` and notify browser tabs.
 */
export interface WSDeviceTaskFinishedPayload {
  type: "task_finished" | "daemon_stopped";
  taskId: string;
  exitCode: number;
  terminalOutput: string;
}

/**
 * Notification pushed when a short command auto-promotes to a long-running background task.
 * Handled in `LocalBackend.ts` and forwarded to the user's browser tabs.
 */
export interface WSDeviceTaskPromotedPayload {
  type: "task_promoted";
  taskId: string;
  pid: number;
  cmd: string;
}

/**
 * Device-initiated unlink request allowing the user to unpair directly from the Windows Companion tray.
 * Handled in `LocalBackend.ts:revokeDevice` to remove the device from the database.
 */
export interface WSDeviceRevokePayload {
  type: "revoke_device" | "revoke-device";
}

/**
 * Union of all inbound message types dispatched by Windows Companion devices.
 */
export type DeviceInboundPayload =
  | WSDevicePairingInitPayload
  | WSDeviceAuthPayload
  | WSDevicePingPayload
  | WSDeviceStatusUpdatePayload
  | WSDeviceCmdResponsePayload
  | WSDeviceCmdChunkPayload
  | WSDeviceTaskFinishedPayload
  | WSDeviceTaskPromotedPayload
  | WSDeviceRevokePayload;

// ---------------------------------------------------------------------------
// Companion Device Outbound Messages (Server -> Windows Companion)
// Emitted by AI tools or gateway services via `ClientDeviceSession.send`.
// ---------------------------------------------------------------------------

/**
 * Command dispatch instruction ordering the companion to execute a terminal or system action.
 * Emitted by agent tools (e.g. `terminal.tool.ts`) via `WebSocketService.sendCmdRequest`.
 */
export interface WSRunCmdMsg {
  type: "RunCMD";
  cmd: any;
  requestId: string;
  taskId?: string;
}

/**
 * Process termination instruction ordering the companion to kill an active ConPTY or PID process.
 * Emitted by `task_kill.tool.ts` or when a task abort signal is tripped.
 */
export interface WSKillTaskMsg {
  type: "kill_task";
  taskId?: string;
  pid?: number;
}

/**
 * Handshake success response issued upon valid 6-digit OTP code verification or JWT token check.
 * Emitted by `Helpers.ts` returning the permanent device authentication token.
 */
export interface WSPairingSuccessMsg {
  type: "PairingSuccess";
  token?: string;
  userId?: string;
  deviceId?: string;
}

/**
 * Handshake failure response issued on invalid pairing code or expired token.
 * Emitted by `Helpers.ts` before severing the socket connection.
 */
export interface WSPairingFailedMsg {
  type: "PairingFailed";
  message: string;
}

/**
 * Heartbeat response frame maintaining device connection liveness.
 */
export interface WSDevicePongMsg {
  type: "pong";
}

/**
 * Acknowledgment response confirming device record revocation.
 */
export interface WSRevokeResponseMsg {
  type: "RevokeResponse";
}

/**
 * Real-time tool permission sync pushed to a companion device on connect or settings change.
 */
export interface WSToolPermissionsMsg {
  type: "tool_permissions";
  disabledTools: string[];
}

export interface WSSudoLockStatus {
  type: "sudo_status";
  sudo_state: DeviceStatusData | null;
}

export interface WSUnlockResponseMsg {
  type: "unlock_response";
  requestId?: string;
  success: boolean;
  msg: string;
  data?: unknown;
}
/**
 * Union of all outbound message types that can be delivered to companion devices.
 */
export type DeviceOutboundPayload =
  | WSRunCmdMsg
  | WSKillTaskMsg
  | WSPairingSuccessMsg
  | WSPairingFailedMsg
  | WSDevicePongMsg
  | WSRevokeResponseMsg
  | WSToolPermissionsMsg
  | WSSudoLockStatus
  | WSUnlockResponseMsg;
