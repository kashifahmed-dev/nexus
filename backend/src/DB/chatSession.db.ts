import { Prisma } from "@prisma/client";
import { prisma } from "./connect.db.js";

export type ChatMessageWithExecutions = Prisma.MessageGetPayload<{
  include: { executions: true };
}>;

export interface PaginatedChatSession {
  id: string;
  title: string;
  summary: string | null;
  compactedAt: Date | null;
  messagesSinceCompact: number;
  createdAt: Date;
  updatedAt: Date;
  messages: ChatMessageWithExecutions[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface GetChatSessionOptions {
  limit?: number;
  cursor?: string;
}

export interface CreateMessageParams {
  chatSessionId: string;
  role: "user" | "assistant";
  content: string;
  workSeconds?: number;
  image?: string;
  isAborted?: boolean;
}

/**
 * Create a new chat session for a user.
 */
export const createChatSession = async (
  userId: string,
  title: string = "New Chat",
) => {
  return await prisma.chatSession.create({
    data: {
      userId,
      title,
    },
  });
};

/**
 * Save a message (user or assistant) to a chat session.
 */
export const createChatMessage = async (params: CreateMessageParams) => {
  const { chatSessionId, role, content, workSeconds, image, isAborted } =
    params;
  return await prisma.message.create({
    data: {
      chatSessionId,
      role,
      content,
      workSeconds: workSeconds ?? 0,
      image: image ?? null,
      isAborted: isAborted ?? false,
    },
  });
};

/**
 * Get Chat Messages from DB to feed in the AI Memory on user new request
 */
export const getRecentChatMessages = async (
  sessionId: string,
  take: number = 10,
  after?: Date | null,
) => {
  return (
    await prisma.message.findMany({
      where: {
        chatSessionId: sessionId,
        ...(after ? { createdAt: { gt: after } } : {}),
      },
      take,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        role: true,
        content: true,
        executions: { select: { toolName: true, status: true, summary: true } },
      },
    })
  ).reverse();
};
/**
 * Fetch a chat session with all messages and execution steps.
 */
export const getChatSession = async (
  userId: string,
  sessionId: string,
  options: GetChatSessionOptions = {},
): Promise<PaginatedChatSession | null> => {
  const limit = Math.min(Math.max(options.limit ?? 10, 1), 50);

  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId, userId },
    select: {
      id: true,
      title: true,
      summary: true,
      compactedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!session) return null;

  const messagesSinceCompact = await countSessionMessages(
    sessionId,
    session.compactedAt,
  );

  const rawMessages = await prisma.message.findMany({
    where: { chatSessionId: sessionId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(options.cursor
      ? {
          cursor: { id: options.cursor },
          skip: 1, // don't repeat the cursor message itself
        }
      : {}),
    include: {
      executions: {
        orderBy: { steps: "asc" },
      },
    },
  });

  const hasMore = rawMessages.length > limit;
  const pageDesc = hasMore ? rawMessages.slice(0, limit) : rawMessages;
  const messages = pageDesc.reverse();

  return {
    ...session,
    messagesSinceCompact,
    messages,
    hasMore,
    nextCursor: hasMore ? (messages[0]?.id ?? null) : null,
  };
};

/**
 * Fetch all sessions for a specific user (for the sidebar).
 */
export const getUserChatSessions = async (userId: string, take = 10) => {
  return await prisma.chatSession.findMany({
    where: { userId },
    take,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { messages: true },
      },
    },
  });
};

/**
 * Delete a session and cascade delete all its messages & executions.
 */
export const deleteChatSession = async (sessionId: string, userId: string) => {
  return await prisma.chatSession.deleteMany({
    where: {
      id: sessionId,
      userId,
    },
  });
};

/**
 * Count total messages in a chat session (used to enforce the 15-message cap).
 */
export const countSessionMessages = async (
  sessionId: string,
  after?: Date | null,
) => {
  return await prisma.message.count({
    where: {
      chatSessionId: sessionId,
      ...(after ? { createdAt: { gt: after } } : {}),
    },
  });
};

export const getChatSessionSummary = async (
  userId: string,
  sessionId: string,
) => {
  return await prisma.chatSession.findUnique({
    where: { id: sessionId, userId },
    select: {
      id: true,
      summary: true,
      compactedAt: true,
    },
  });
};

/**
 * Save a newly generated compact summary for a session.
 */
export const saveChatSessionSummary = async (
  userId: string,
  sessionId: string,
  summary: string,
) => {
  return await prisma.chatSession.update({
    where: { id: sessionId, userId },
    data: {
      summary,
      compactedAt: new Date(),
    },
    select: {
      id: true,
      summary: true,
      compactedAt: true,
    },
  });
};
