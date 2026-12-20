import { ClientSession } from "../ws.frontend.service.js";
import { WebSocketService } from "../websocket.main.service.js";
import {
  WSStopAIPayload,
  WSSyncSessionPayload,
} from "../Types/ws.frontend.types.js";

import { activeRunners, deviceClients } from "../../../stores/ws.store.js";
type InboundAction =
  | "ping"
  | "get_devices"
  | "stop_ai"
  | "sync_session"
  | "chat_send";

const handlePing = (clientFE: ClientSession) => {
  clientFE.send({ type: "pong" });
};

const handleGetDevices = async (clientFE: ClientSession) => {
  const devices = await WebSocketService.GetDevices(clientFE.userId);
  clientFE.send({
    type: "device_list",
    devices,
  });
};

const handleStopAI = (clientFE: ClientSession, payload: WSStopAIPayload) => {
  const { sessionId } = payload;
  if (!sessionId) return;
  const runner = activeRunners.get(sessionId);
  if (runner) {
    runner.abort();
    activeRunners.delete(sessionId);
  }
  // Notify all user tabs that execution was stopped
  WebSocketService.sendToClient(clientFE.userId, {
    type: "stoped_response",
    sessionId,
  });
};

const handleSyncSession = (
  clientFE: ClientSession,
  payload: WSSyncSessionPayload,
) => {
  const { sessionId } = payload;
  if (!sessionId) return;

  const activeRun = WorkingOnStore.getRun(sessionId);

  clientFE.send({
    type: "session_state",
    sessionId,
    isRunning: !!activeRun,
    stage: activeRun ? "executing" : undefined,
    data: activeRun
      ? {
          workingon:
            activeRun.steps[activeRun.steps.length - 1]?.label || "Working...",
          executions: activeRun.steps,
          userMessage: activeRun.userMessage,
        }
      : undefined,
  });
};
import { WSChatSendPayload } from "../Types/ws.frontend.types.js";
import { CallNexus } from "../../../AI/nexus.main.js";
import { WorkingOnStore } from "../../../stores/workingonStore.store.js";
import { createChatSession } from "../../../DB/chatSession.db.js";
import { CheckSudoStatus } from "../../auth/sudo.service.js";
import { getDailyTokenUsage } from "../../../AI/Token_Expense/Token.calculator.js";
import WebSocket from "ws";

const handleChatSend = async (
  clientFE: ClientSession,
  payload: WSChatSendPayload,
) => {
  const { content, deviceId } = payload;
  let targetSessionId = payload.sessionId;
  // Validate device is selected & online
  if (!deviceId) {
    clientFE.send({
      type: "ai_done",
      sessionId: targetSessionId || "",
      stage: "aborted",
      reply: "⚠️ Please select a target companion device first.",
      workSeconds: 0,
      isAborted: true,
    });
    return;
  }

  const userDevices = deviceClients.get(clientFE.userId);
  const targetDevice = userDevices?.get(deviceId);
  if (!targetDevice || targetDevice.ws.readyState !== 1) {
    clientFE.send({
      type: "ai_done",
      sessionId: targetSessionId || "",
      stage: "aborted",
      reply: `Target device "${targetDevice?.deviceName || deviceId}" is currently offline.`,
      workSeconds: 0,
      isAborted: true,
    });
    return;
  }
  if (!targetDevice.isService) {
    clientFE.send({
      type: "ai_done",
      sessionId: targetSessionId || "",
      stage: "aborted",
      reply: "⚠️ Command execution service is disabled on this device.",
      workSeconds: 0,
      isAborted: true,
    });
    return;
  }
  const currentLockStatus = await CheckSudoStatus(clientFE.userId, deviceId);
  if (!currentLockStatus.data?.isUnlocked) {
    clientFE.send({
      type: "ai_done",
      sessionId: targetSessionId || "",
      stage: "aborted",
      reply: "Please Unlock 🔓 the Device to Start Executions on it.",
      workSeconds: 0,
      isAborted: true,
    });
    return;
  }

  try {
    const usage = await getDailyTokenUsage(clientFE.userId);
    if (usage.remaining <= 0) {
      clientFE.send({
        type: "ai_done",
        sessionId: targetSessionId || "",
        stage: "aborted",
        reply: `Daily AI token limit reached (${usage.limit.toLocaleString()}). Resets at ${usage.resetAt.toISOString()}.`,
        workSeconds: 0,
        isAborted: true,
      });
      return;
    }
  } catch (err) {
    console.warn("[TOKENS] Pre-check skipped due to Redis error:", err);
  }
  const usage = await getDailyTokenUsage(clientFE.userId);
  if (usage.remaining < 0) {
    clientFE.send({
      type: "ai_done",
      sessionId: targetSessionId,
    });
  }
  if (!targetSessionId) {
    //Abort controller on stop button
    const title =
      content.split(" ").length > 6
        ? content.split(" ").slice(0, 4).join(" ").trim() + "..."
        : content;
    const session = await createChatSession(clientFE.userId, title);
    targetSessionId = session.id;
  }
  const abortController = new AbortController();
  activeRunners.set(targetSessionId, abortController);

  WebSocketService.sendToClient(clientFE.userId, {
    type: "new_user_message",
    sessionId: targetSessionId || "",
    message: {
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    },
  });

  // Run the AI Orchestrator with real-time streaming
  try {
    const result = await CallNexus({
      userId: clientFE.userId,
      deviceId,
      sessionId: targetSessionId,
      content,
      signal: abortController.signal,
      onLiveEvent: (liveEvent) => {
        // Broadcasts every live micro-step to all connected tabs
        WebSocketService.sendToClient(clientFE.userId, {
          type: "ai_data",
          sessionId: targetSessionId || liveEvent.runId,
          stage: "executing",
          stageMessage: liveEvent.step.label,
          data: {
            workingon: liveEvent.step.label,
            executions: [liveEvent.step],
          },
        });
      },
    });

    // Broadcast completion to all tabs
    WebSocketService.sendToClient(clientFE.userId, {
      type: "ai_done",
      sessionId: result.sessionId,
      stage: "completed",
      reply: result.reply,
      workSeconds: result.workSeconds,
      isAborted: false,
    });
  } catch (err: any) {
    const isAborted = abortController.signal.aborted;
    WebSocketService.sendToClient(clientFE.userId, {
      type: "ai_done",
      sessionId: targetSessionId || "",
      stage: "aborted",
      reply: isAborted
        ? "Process was stopped by user."
        : `Execution encountered an error: ${err?.message || "Unknown error"}`,
      workSeconds: 0,
      isAborted: true,
    });
  } finally {
    if (targetSessionId) {
      activeRunners.delete(targetSessionId);
    }
  }
};
/**
 * ### Frontend incoming message type handlers
 * Calling them using the args seperator ...args
 */
export const frontendActionHandlers: Record<
  InboundAction,
  (clientFE: ClientSession, payload: any) => Promise<void> | void
> = {
  ping: handlePing,
  get_devices: handleGetDevices,
  stop_ai: handleStopAI,
  sync_session: handleSyncSession,
  chat_send: handleChatSend,
};
