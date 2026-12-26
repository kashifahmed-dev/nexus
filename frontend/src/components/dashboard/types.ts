export type DashboardSession = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
};

export type DashboardToolBreakdown = {
  toolName: string;
  count: number;
  failed: number;
};

export type DashboardDailyActivity = {
  date: string;
  label: string;
  tools: number;
};

export type DashboardAnalyticsData = {
  tools: {
    total: number;
    completed: number;
    failed: number;
    successRate: number;
    avgDurationMs: number;
    breakdown: DashboardToolBreakdown[];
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
    resetAt: string;
  };
  dailyActivity: DashboardDailyActivity[];
};
