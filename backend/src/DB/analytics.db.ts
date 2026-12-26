import { prisma } from "./connect.db.js";
import { getDailyTokenUsage } from "../AI/Token_Expense/Token.calculator.js";

export interface ToolBreakdownItem {
  toolName: string;
  count: number;
  failed: number;
}

export interface DailyActivityPoint {
  date: string;
  label: string;
  tools: number;
}

export interface UserAnalytics {
  tools: {
    total: number;
    completed: number;
    failed: number;
    successRate: number;
    avgDurationMs: number;
    breakdown: ToolBreakdownItem[];
  };
  messages: {
    total: number;
    userPrompts: number;
    assistantReplies: number;
    abortedCount: number;
    avgWorkSeconds: number;
  };
  sessions: {
    total: number;
  };
  images: {
    total: number;
    active: number;
  };
  tokens: {
    used: number;
    limit: number;
    remaining: number;
    resetAt: Date;
  };
  dailyActivity: DailyActivityPoint[];
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function getUserAnalytics(userId: string): Promise<UserAnalytics> {
  const now = new Date();
  const sevenDaysAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  const executionWhere = {
    message: {
      chatSession: {
        userId,
      },
    },
  };

  const messageWhere = {
    chatSession: {
      userId,
    },
  };

  const [
    totalTools,
    failedTools,
    toolAgg,
    toolGroups,
    failedGroups,
    recentExecutions,
    totalMessages,
    userPrompts,
    abortedCount,
    assistantAgg,
    totalSessions,
    totalImages,
    activeImages,
    tokens,
  ] = await Promise.all([
    prisma.execution.count({ where: executionWhere }),
    prisma.execution.count({
      where: { ...executionWhere, status: "failed" },
    }),
    prisma.execution.aggregate({
      where: executionWhere,
      _avg: { durationMs: true },
    }),
    prisma.execution.groupBy({
      by: ["toolName"],
      where: executionWhere,
      _count: { toolName: true },
      orderBy: { _count: { toolName: "desc" } },
      take: 6,
    }),
    prisma.execution.groupBy({
      by: ["toolName"],
      where: { ...executionWhere, status: "failed" },
      _count: { toolName: true },
    }),
    prisma.execution.findMany({
      where: {
        ...executionWhere,
        createdAt: { gte: sevenDaysAgo },
      },
      select: { createdAt: true },
    }),
    prisma.message.count({ where: messageWhere }),
    prisma.message.count({ where: { ...messageWhere, role: "user" } }),
    prisma.message.count({ where: { ...messageWhere, isAborted: true } }),
    prisma.message.aggregate({
      where: {
        ...messageWhere,
        role: "assistant",
        workSeconds: { gt: 0 },
      },
      _avg: { workSeconds: true },
      _count: { _all: true },
    }),
    prisma.chatSession.count({ where: { userId } }),
    prisma.image.count({ where: { device: { userId } } }),
    prisma.image.count({ where: { device: { userId }, isDeleted: false } }),
    getDailyTokenUsage(userId),
  ]);

  const failedByTool = new Map<string, number>();
  for (const row of failedGroups) {
    failedByTool.set(row.toolName, row._count.toolName);
  }

  const breakdown: ToolBreakdownItem[] = toolGroups.map((row) => ({
    toolName: row.toolName,
    count: row._count.toolName,
    failed: failedByTool.get(row.toolName) ?? 0,
  }));

  const completedTools = Math.max(0, totalTools - failedTools);
  const successRate =
    totalTools > 0 ? Math.round((completedTools / totalTools) * 100) : 100;

  // Build 7-day bucket array in UTC
  const dayCounts = new Map<string, number>();
  for (const item of recentExecutions) {
    const key = item.createdAt.toISOString().split("T")[0];
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }

  const dailyActivity: DailyActivityPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i),
    );
    const key = d.toISOString().split("T")[0];
    dailyActivity.push({
      date: key,
      label: WEEKDAY_LABELS[d.getUTCDay()],
      tools: dayCounts.get(key) ?? 0,
    });
  }

  return {
    tools: {
      total: totalTools,
      completed: completedTools,
      failed: failedTools,
      successRate,
      avgDurationMs: Math.round(toolAgg._avg.durationMs ?? 0),
      breakdown,
    },
    messages: {
      total: totalMessages,
      userPrompts,
      assistantReplies: Math.max(0, totalMessages - userPrompts),
      abortedCount,
      avgWorkSeconds: Number((assistantAgg._avg.workSeconds ?? 0).toFixed(1)),
    },
    sessions: {
      total: totalSessions,
    },
    images: {
      total: totalImages,
      active: activeImages,
    },
    tokens,
    dailyActivity,
  };
}
