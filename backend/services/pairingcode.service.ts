import redis from "./redis.upstash.service.js";

export const generateNewCode = () => {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
};

export const storePairingCode = async (userId: string, code: string) => {
  if (!redis) {
    console.error("[REDIS SERVICE] Redis service is not reachable");
    return;
  }
  const oldCode = await redis.get<string>(`user:${userId}`);
  if (oldCode) await redis.del(`pairing:${oldCode}`);
  await redis.set(`user:${userId}`, code, { ex: 300 });
  await redis.set(`pairing:${code}`, userId, { ex: 300 });
};
export const getActivePairingCode = async (
  userId: string,
): Promise<{ code: string | null; expiresIn: number }> => {
  if (!redis) {
    return { code: null, expiresIn: 0 };
  }
  const code = await redis.get<string>(`user:${userId}`);
  if (!code) {
    return { code: null, expiresIn: 0 };
  }
  const ttl = await redis.ttl(`user:${userId}`);
  return {
    code,
    expiresIn: ttl > 0 ? ttl : 0,
  };
};

export const getUserIdFromPairingCode = async (
  code: string,
): Promise<string | null> => {
  if (!redis) {
    console.error("[REDIS SERVICE] Redis service is not reachable");
    return null;
  }
  return await redis.get<string>(`pairing:${code}`);
};

export const validateCode = async (
  code: string,
): Promise<{ success: boolean; msg: string; userId: string }> => {
  const userId = await redis.get<string>(`pairing:${code}`);
  if (!userId) {
    return {
      success: false,
      msg: "Code Expired, Retry please",
      userId: "",
    };
  }
  return { success: true, msg: "Code Valid", userId };
};

export const removePairingCode = async (code: string, userId?: string) => {
  if (!redis) {
    console.error("[REDIS SERVICE] Redis service is not reachable");
    return;
  }
  await redis.del(`pairing:${code}`);
  if (userId) {
    await redis.del(`user:${userId}`);
  }
};
