import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import authRoutes from "./routes/auth.route.js";
import chatRoutes from "./routes/chat.route.js";
import deviceRoutes from "./routes/device.routes.js";
import mcpRoutes from "./routes/mcp.route.js";
import oauthRoutes from "./routes/oauth.route.js";

import { logFail, logInfo } from "../../Tests/helper.logs.js";
import globalErrorHandler from "./handlers/error.handler.js";
import { env } from "../../configs/env.config.js";
import { rateLimiter } from "./middlewares/rate_limiter.middleware.js";
import { mcpNodeHandler } from "./MCP/mcp-server.js";
import { mcpAuth } from "./middlewares/auth/mcp.auth.js";
dotenv.config();

const app = express();

// That makes req.ip use the real client IP behind Render's proxy
// instead of lumping everyone into one rate-limit bucket.
app.set("trust proxy", 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        (Boolean(env.LOCAL_IP) && origin === env.LOCAL_IP) ||
        (Boolean(env.FE_URL) && origin === env.FE_URL) ||
        (Boolean(env.TUNNEL_FE_URL) && origin === env.TUNNEL_FE_URL)
      ) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy violation"));
      }
    },
    credentials: true,
  }),
);
app.all("/mcp", rateLimiter(60, 60), mcpAuth, mcpNodeHandler);

app.use(express.json());

app.use((req, res, next) => {
  const isDevMode = env.NODE_ENV !== "production";

  const start = Date.now();

  const time = new Date().toLocaleTimeString();
  if (isDevMode)
    logInfo(
      "Handling Request",
      `[${time}] | ${req.method} | ${req.originalUrl} | ${JSON.stringify(req.body)}`,
      "cyan",
    );

  res.on("error", (err) => {
    if (isDevMode)
      logFail(
        `[HTTP ERROR] ${req.method},${req.originalUrl},${res.statusCode}, Error: ${err}`,
        "red",
      );
  });
  res.on("finish", () => {
    if (isDevMode) {
      const duration = Date.now() - start;
      const endTime = new Date().toLocaleTimeString();
      logInfo(
        "Outgoing Reqeust",
        `[${endTime}] | ${req.method} | ${req.originalUrl} | ${res.statusCode}  | ${duration}ms`,
        "blue",
      );
    }
  });

  next();
});
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ): void => {
    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
      console.error("[SERVER] Invalid JSON payload received:", err.message);
      res.status(400).json({
        success: false,
        message: "Invalid JSON payload",
        data: null,
      });
      return;
    }
    next(err);
  },
);

// --- 1. HEALTH CHECK ---
app.get("/api/health", rateLimiter(1, 60), async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Health check successful",
    data: null,
  });
});

// MAIN ROUTES...

app.use("/api/auth", authRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/mcp", mcpRoutes);
app.use("/.well-known", oauthRoutes);
app.use((req, res, next) => {
  const err: any = new Error(
    `Route ${req.method} ${req.originalUrl} not found.`,
  );
  err.status = 404;
  next(err); // 👈 Hands it to globalErrorHandler!
});

app.use(globalErrorHandler);
export default app;
