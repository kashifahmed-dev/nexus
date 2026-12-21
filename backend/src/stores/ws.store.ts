import {
  ClientTabs,
  PendingRequest,
  PendingRequestsMap,
  PendingTask,
  UserDevicesMap,
} from "../services/websocket/Types/ws.server.types.js";

/**
 * **Active AI task abort signals Map**
 *
 * *sessionId => AbortController*
 * */
export const activeRunners = new Map<string, AbortController>();

/**
 * **Active Web Browser tabs per user**
 *
 * *userId => ClientTabs (Set of Class ClientSession)*
 */
export const userClients = new Map<string, ClientTabs>();

/**
 * **Active Windows Companion devices per user**
 *
 * type UserDevicesMap = Map<string, ClientDeviceSession>
 *
 * Registry of online companion devices keyed by deviceId for a specific user ID.
 */
export const deviceClients = new Map<string, UserDevicesMap>();

/**
 * Terminal commands awaiting exitCode for the middle message of the AI to retreive and ran further
 * */
export const pendingTasks = new Map<string, PendingTask>();

/**
 * **Pending requests of the Specific Device**
 *
 */
export const pendingRequestsPerDeviceMap = new Map<
  string,
  PendingRequestsMap
>();

// 15-second grace reconnection timers (currently scattered in LocalBackend.ts)
export const deviceDisconnectionTimers = new Map<
  string,
  NodeJS.Timeout | null
>();
