import {
  ClientTabs,
  PendingRequest,
  PendingTask,
  UserDevicesMap,
} from "../services/websocket/Types/ws.server.types.js";

// 1. Active AI task abort signals (What you just added!)
export const activeRunners = new Map<string, AbortController>();

// 2. Active Web Browser tabs per user (currently scattered in WebSocketService.userClients)
export const userClients = new Map<string, ClientTabs>();

// 3. Active Windows Companion devices per user (currently scattered in WebSocketService.deviceClients)
export const deviceClients = new Map<string, UserDevicesMap>();

// 4. ConPTY terminal commands awaiting exitCode (currently in WebSocketService.pendingTasks)
export const pendingTasks = new Map<string, PendingTask>();

// 5. Synchronous RPC requests awaiting reply (currently in WebSocketService.pendingRequest)
export const pendingRequests = new Map<string, PendingRequest>();

// 6. 15-second grace reconnection timers (currently scattered in LocalBackend.ts)
export const deviceDisconnectionTimers = new Map<
  string,
  NodeJS.Timeout | null
>();
