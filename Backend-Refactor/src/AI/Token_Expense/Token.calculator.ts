import redis from "../../DB/redis.db.js";

export const DAILY_TOKEN_LIMIT = 1_000_000;
const TTL_SECONDS = 60 * 60 * 48; // 48h

function getDailyKey(userId: string) {
  const now = new Date();
  const todayUTC = now.toISOString().split("T")[0];
  const resetAt = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  return { redisKey: `ai:tokens:${userId}:${todayUTC}`, resetAt };
}

export const getDailyTokenUsage = async (userId: string) => {
  const { redisKey, resetAt } = getDailyKey(userId);
  const used = Number(await redis.get(redisKey)) || 0;
  const remaining = Math.max(0, DAILY_TOKEN_LIMIT - used);

  return {
    used,
    limit: DAILY_TOKEN_LIMIT,
    remaining,
    resetAt,
  };
};

export const incrementUsedTokens = async (
  raw: any,
  userId: string,
  inputText: string,
  outputText: string,
) => {
  const exact =
    raw?.data?.usage?.total_tokens ??
    raw?.usage?.total_tokens ??
    raw?.usageMetadata?.totalTokenCount;

  const tokens =
    typeof exact === "number" && exact > 0
      ? Math.ceil(exact)
      : Math.ceil((inputText.length + outputText.length) / 4);

  const { redisKey, resetAt } = getDailyKey(userId);
  const newTotal = await redis.incrby(redisKey, tokens);

  if (newTotal === tokens) {
    await redis.expire(redisKey, TTL_SECONDS);
  }

  return {
    added: tokens,
    used: newTotal,
    limit: DAILY_TOKEN_LIMIT,
    remaining: Math.max(0, DAILY_TOKEN_LIMIT - newTotal),
    exceeded: newTotal >= DAILY_TOKEN_LIMIT,
    resetAt,
  };
};
