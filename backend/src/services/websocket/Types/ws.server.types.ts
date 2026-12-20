import { WebSocket } from "ws";
import { ClientSession } from "../ws.frontend.service.js";
import { ClientDeviceSession } from "../ws.device.service.js";
import {
  ClientInboundPayload,
  ClientOutboundPayload,
} from "./ws.frontend.types.js";
import {
  DeviceInboundPayload,
  DeviceOutboundPayload,
} from "./ws.device.types.js";

/**
 * Multi-tab multiplexer mapping a single user ID to all their active browser sessions.
 * Managed by `WebSocketService.userClients` and synced when `Frontend.ts` connects or disconnects.
 */
export type ClientTabs = Set<ClientSession>;

/**
 * Registry of online companion devices keyed by deviceId for a specific user ID.
 * Managed by `WebSocketService.deviceClients` and updated via `LocalBackend.ts`.
 */
export type UserDevicesMap = Map<string, ClientDeviceSession>;

/**
 * Low-level socket extension used during the initial unauthenticated handshake phase.
 * Tracks transient connection metadata in `WebSocketService.onInitialMessage`
 * before the socket is promoted to either a `ClientSession` or `ClientDeviceSession`.
 */
export interface CustomWebSocket extends WebSocket {
  isAlive?: boolean;
  userId?: string;
  deviceId?: string;
  deviceName?: string;
  isAuthenticated?: boolean;
  pairingCode?: string;
  service?: boolean;
  ipAddress?: string;
  watchdogTimer?: NodeJS.Timeout | null;
}

/**
 * Represents an asynchronous command completion future.
 * Stored in `WebSocketService.pendingTasks` when a tool initiates a command on a companion device,
 * and resolved when the device emits `task_finished` or `daemon_stopped`.
 */
export interface PendingTask {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  timer: NodeJS.Timeout;
}

/**
 * Represents a synchronous RPC-style request/response cycle.
 * Stored in `WebSocketService.pendingRequest` and resolved when the target device returns `cmd_response`.
 */
export interface PendingRequest {
  requestId: string;
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  timer: NodeJS.Timeout;
  deviceId?: string;
  deviceName?: string;
}

/**
 * Universal inbound payload received by `WebSocketService.onInitialMessage` or session message handlers.
 * Discriminates between client actions (chat, stop, sync) and device events (chunks, task completions).
 */
export type IncomingWSPayload = (
  | ClientInboundPayload
  | DeviceInboundPayload
) & {
  [key: string]: any;
};

/**
 * Universal outbound payload emitted by the WebSocket Gateway.
 * Dispatched to either user browser tabs via `WebSocketService.sendToClient`
 * or companion machines via `ClientDeviceSession.send`.
 */
export type OutboundWSPayload = ClientOutboundPayload | DeviceOutboundPayload;
