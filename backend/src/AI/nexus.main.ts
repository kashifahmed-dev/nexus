import { randomUUID } from "crypto";
import { getAgents } from "./agents/index.js";
import {
  WorkingOnStore,
  WorkingOnLiveEvent,
} from "../stores/workingonStore.store.js";
import { saveExecutions } from "../DB/executions.db.js";
import {
  countSessionMessages,
  createChatSession,
  createChatMessage,
  getChatSessionSummary,
  getRecentChatMessages,
} from "../DB/chatSession.db.js";

const MAX_SESSION_MESSAGES = 15;

export interface NexusLoopInput {
  userId: string;
  content: string;
  sessionId?: string;
  deviceId?: string;
  signal?: AbortSignal;
  imageBase64?: string;
  onLiveEvent?: (event: WorkingOnLiveEvent) => void;
}

export interface NexusLoopResult {
  sessionId: string;
  userMessageId: string;
  assistantMessageId: string;
  reply: string;
  workSeconds: number;
  isComplete: boolean;
}

/**
 * ### Main Nexus Orchestrator Loop
 * 1. Resolves / creates a ChatSession in DB
 * 2. Saves the incoming User Message
 * 3. Initializes WorkingOnStore run and attaches live event stream
 * 4. Executes custom_agents.executor.workLoop
 * 5. Saves the Assistant Message in DB
 * 6. Encrypts and persists all execution steps via saveExecutions
 * 7. Cleans up RAM and returns structured result
 */

export const CallNexus = async (
  input: NexusLoopInput,
): Promise<NexusLoopResult> => {
  const { userId, content, deviceId, signal, imageBase64, onLiveEvent } = input;

  // 1. Resolve or create chat session
  let sessionId = input.sessionId;
  let sessionSummary: string | null = null;
  let compactedAt: Date | null = null;
  if (!sessionId) {
    const title =
      content.length > 35 ? content.slice(0, 32).trim() + "..." : content;
    const session = await createChatSession(userId, title);
    sessionId = session.id;
  } else {
    const sessionMeta = await getChatSessionSummary(userId, sessionId);
    sessionSummary = sessionMeta?.summary ?? null;
    compactedAt = sessionMeta?.compactedAt ?? null;

    const msgCount = await countSessionMessages(sessionId, compactedAt);
    if (msgCount >= MAX_SESSION_MESSAGES) {
      return {
        sessionId,
        userMessageId: "",
        assistantMessageId: "",
        reply:
          "Message limit reached (15). Compact this chat or start a new chat to continue.",
        workSeconds: 0,
        isComplete: false,
      };
    }
  }

  // 2. Persist User Message
  const userMessage = await createChatMessage({
    chatSessionId: sessionId,
    role: "user",
    content,
    image: imageBase64 ? "[IMAGE_ATTACHED]" : undefined,
  });

  // 3. Init Run in WorkingOnStore with user & device context
  const runId = `run_${randomUUID()}`;
  WorkingOnStore.initRun(
    runId,
    { userMessage: content, userId, deviceId },
    onLiveEvent,
  );

  const startTime = Date.now();

  try {
    const recentAfterCompact = await getRecentChatMessages(
      sessionId,
      10,
      compactedAt,
    );
    const recentText = recentAfterCompact
      .filter((msg) => msg.id !== userMessage.id)
      .map((msg) => {
        const execSummary = msg.executions?.length
          ? `\n  [Tools used: ${msg.executions
              .map(
                (e) =>
                  `${e.toolName} (${e.status})${e.summary ? `: ${e.summary}` : ""}`,
              )
              .join("; ")}]`
          : "";

        return `${msg.role.toUpperCase()}: ${msg.content}${execSummary}`;
      })
      .join("\n\n");

    const userContext = [
      sessionSummary ? `[CONVERSATION SUMMARY]\n${sessionSummary}` : "",
      recentText,
    ]
      .filter(Boolean)
      .join("\n\n");

    // Run Executor Agent
    const result = await getAgents().executor.workLoop({
      request: content,
      userContext,
      imageBase64,
      runId,
      signal,
    });

    const workSeconds = Math.max(
      1,
      Math.round((Date.now() - startTime) / 1000),
    );
    const replyText = result.finalMessage || "Task completed.";

    // 5. Persist Assistant Message
    const assistantMessage = await createChatMessage({
      chatSessionId: sessionId,
      role: "assistant",
      content: replyText,
      workSeconds,
    });

    // 6. Encrypt and persist all tool execution cards to DB (also cleans up RAM)
    await saveExecutions(assistantMessage.id, runId);

    return {
      sessionId,
      userMessageId: userMessage.id,
      assistantMessageId: assistantMessage.id,
      reply: replyText,
      workSeconds,
      isComplete: result.isComplete,
    };
  } catch (error: any) {
    console.error("[CallNexus ERROR]:", error);

    const workSeconds = Math.max(
      1,
      Math.round((Date.now() - startTime) / 1000),
    );
    const isAborted = signal?.aborted || error?.name === "AbortError";
    const errorMessage = isAborted
      ? "Process was stopped by user."
      : "Something went wrong. Please try again.";

    let assistantMessageId = "";

    try {
      const assistantMessage = await createChatMessage({
        chatSessionId: sessionId,
        role: "assistant",
        content: errorMessage,
        workSeconds,
        isAborted: true,
      });
      assistantMessageId = assistantMessage.id;
      await saveExecutions(assistantMessage.id, runId);
    } catch (dbErr) {
      console.error("[CallNexus DB SAVE ERROR]:", dbErr);
    }

    return {
      sessionId,
      userMessageId: userMessage.id,
      assistantMessageId,
      reply: errorMessage,
      workSeconds,
      isComplete: false,
    };
  } finally {
    WorkingOnStore.deleteRun(runId);
  }
};
