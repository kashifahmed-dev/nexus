import { prisma } from "./connect.db.js";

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
) => {
  return (
    await prisma.message.findMany({
      where: { chatSessionId: sessionId },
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
export const getChatSession = async (userId: string, sessionId: string) => {
  return await prisma.chatSession.findUnique({
    where: { id: sessionId, userId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          executions: {
            orderBy: { steps: "asc" },
          },
        },
      },
    },
  });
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
