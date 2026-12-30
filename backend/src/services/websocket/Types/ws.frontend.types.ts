import { WorkingOnStep } from "../../../stores/workingonStore.store.js";
import { DeviceStatusData } from "../../auth/sudo.service.js";

/**
 * High-level lifecycle state machine for user request progression.
 * Emitted by `Frontend.ts` and consumed by UI status badges / progress bars:
 * - `received`: Gateway has ingested and validated the WebSocket payload.
 * - `device_check`: Validating availability of the selected companion PC.
 * - `thinking`: AI model is reasoning or drafting a multi-step execution plan.
 * - `executing`: Companion PC is executing terminal or GUI tool actions.
 * - `persisting`: Storing encrypted execution records and session messages in PostgreSQL.
 * - `completed`: Full request loop finished successfully.
 * - `aborted`: Execution cancelled via client `stop_ai` signal.
 */
export type PipelineStage =
  | "received"
  | "device_check"
  | "thinking"
  | "executing"
  | "persisting"
  | "completed"
  | "aborted";

// ---------------------------------------------------------------------------
// Client Inbound Payloads (Browser -> Server)
// Handled by `Frontend.ts` via the action dispatcher.
// ---------------------------------------------------------------------------

/**
 * Dispatched by the frontend chat bar to initiate an AI execution turn.
 * Handled by `Frontend.ts:handleChatSend` and routed directly to `CallNexus`.
 */
export interface WSChatSendPayload {
  type: "chat_send";
  sessionId?: string;
  deviceId?: string;
  content: string;
  model?: {
    provider?: string;
    name?: string;
    isLiveModel?: boolean;
  };
}

/**
 * Dispatched by the frontend stop button to abort an active AI turn.
 * Handled by `Frontend.ts:handleStopAI` to trip the corresponding `AbortController`.
 */
export interface WSStopAIPayload {
  type: "stop_ai";
  sessionId: string;
}

/**
 * Dispatched on page reload or tab switch to catch up with active execution state.
 * Handled by `Frontend.ts:handleSyncSession` reading from `WorkingOnStore.getRun`.
 */
export interface WSSyncSessionPayload {
  type: "sync_session";
  sessionId: string;
}

/**
 * Client heartbeat keepalive frame to maintain connection through intermediate proxies.
 */
export interface WSPingPayload {
  type: "ping";
}

/**
 * Union of all inbound payloads accepted from browser client sessions.
 */
export type ClientInboundPayload =
  | WSChatSendPayload
  | WSStopAIPayload
  | WSSyncSessionPayload
  | WSPingPayload;

// ---------------------------------------------------------------------------
// Client Outbound Messages (Server -> Browser)
// Emitted via `WebSocketService.sendToClient` to synchronize all user tabs.
// ---------------------------------------------------------------------------

/**
 * Real-time execution telemetry frame pushed during active AI turns.
 * Emitted via `onLiveEvent` callback in `Frontend.ts` to render live terminal and spinner updates.
 */
export interface WSAIDataMsg {
  type: "ai_data";
  sessionId: string;
  stage: PipelineStage;
  stageMessage?: string;
  data?: {
    workingon?: string;
    executions?: WorkingOnStep[];
  };
}

/**
 * Terminal response frame dispatched when an AI turn concludes or is aborted.
 * Signals the frontend to unlock the input composer and append the assistant's final response.
 */
export interface WSFinalAIMsg {
  type: "ai_done";
  sessionId: string;
  stage: "completed" | "aborted";
  reply: string;
  workSeconds: number;
  isAborted?: boolean;
  executions?: WorkingOnStep[];
}

/**
 * Synchronization response returning the live state of a requested chat session.
 * Dispatched by `Frontend.ts:handleSyncSession` in reply to a `sync_session` request.
 */
export interface WSSessionStateMsg {
  type: "session_state";
  sessionId: string;
  isRunning: boolean;
  stage?: PipelineStage;
  data?: {
    workingon?: string;
    executions?: WorkingOnStep[];
    userMessage?: string;
  };
}

/**
 * Server acknowledgment frame responding to client ping requests.
 */
export interface WSPongMsg {
  type: "pong";
}

/**
 * Confirmation frame acknowledging that an AI execution was halted by user request.
 */
export interface WSStoppedResponseMsg {
  type: "stoped_response";
  sessionId: string;
}

export type Device = {
  id: string;
  hasPin: boolean;
  deviceName?: string;
  name?: string;
  ipAddress?: string;
  isOnline?: boolean;
  online?: boolean;
  isConnected?: boolean;
  isUnlocked?: boolean;
  unlockedUntil?: number | null;
  service?: boolean;
  disabledTools?: string[];
  lastSeen?: string;
};
/**
 * Complete registry of registered companion devices dispatched on connection or device list request.
 */
export interface WSDeviceListMsg {
  type: "device_list";
  devices: Array<Device>;
}

/**
 * Real-time presence frame pushed when a companion device connects, disconnects, or changes IP.
 */
export interface WSDeviceStatusMsg {
  type: "device_status";
  device: {
    id: string;
    deviceName: string;
    lastSeen?: string;
    isUnlocked?: boolean;
    unlockedUntil?: number | null;
    ipAddress?: string;
    service?: boolean;
  };
  online: boolean;
  sudo_state?: DeviceStatusData | null;
  disabledTools?: string[];
  status?: "online" | "offline" | "reconnecting";
}

/**
 * Notification frame emitted when a companion device is unlinked or revoked.
 */
export interface WSDeviceRemovedMsg {
  type: "device_removed";
  deviceId: string;
}

/**
 * Broadcast frame synchronizing a newly submitted user prompt across all active browser tabs.
 */
export interface WSNewUserMessage {
  type: "new_user_message";
  sessionId: string;
  message: {
    role: "user";
    content: string;
    timestamp: string;
  };
}

/**
 * Real-time terminal stdout/stderr stream chunk forwarded from a companion PC.
 */
export interface WSCmdChunkMsg {
  type: "cmd_chunk";
  taskId: string;
  chunk: string;
}

/**
 * Terminal task completion event forwarded from a companion PC.
 */
export interface WSTaskFinishedMsg {
  type: "task_finished" | "daemon_stopped";
  taskId: string;
  exitCode: number;
  terminalOutput: string;
}

/**
 * Notification frame when a running command auto-promotes to a background task.
 */
export interface WSTaskPromotedMsg {
  type: "task_promoted";
  taskId: string;
  pid: number;
  cmd: string;
}
export interface WSPairDeviceEvent {
  type: "device_paired";
  deviceId: string;
  deviceName: string;
}

/**
 * Union of all outbound payloads that can be delivered to browser client sessions.
 */
export type ClientOutboundPayload =
  | WSAIDataMsg
  | WSFinalAIMsg
  | WSSessionStateMsg
  | WSPongMsg
  | WSStoppedResponseMsg
  | WSDeviceListMsg
  | WSDeviceStatusMsg
  | WSDeviceRemovedMsg
  | WSNewUserMessage
  | WSCmdChunkMsg
  | WSTaskFinishedMsg
  | WSTaskPromotedMsg
  | WSPairDeviceEvent;
