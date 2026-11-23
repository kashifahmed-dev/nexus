import { Request, Response, NextFunction } from "express";
import redis from "../../DB/redis.db.js";
import { normalResponse } from "../helpers/response.helper.js";

export const rateLimiter = (
  maxRequests: number = 5,
  windowSeconds: number = 60,
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = req.ip || req.headers["x-forwarded-for"] || "ip";
      const key = `rl:${ip}:${req.baseUrl || ""}${req.path}`;

      const requests = await redis.incr(key);
      if (requests === 1) await redis.expire(key, windowSeconds);

      if (requests > maxRequests) {
        const remainingTtl = await redis.ttl(key);
        const retryAfter = remainingTtl > 0 ? remainingTtl : windowSeconds;
        return normalResponse(res, 429, {
          success: false,
          msg: "Too many requests from this IP. Please slow down and wait a minute.",
          data: { retryAfter },
        });
      }
      next();
    } catch {
      next(); // Fail open if Redis has a hiccup
    }
  };
};
