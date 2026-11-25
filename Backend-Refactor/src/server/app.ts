import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import authRoutes from "./routes/auth.route.js";
import deviceRoutes from "./routes/device.routes.js";
import { normalResponse } from "./helpers/response.helper.js";
import { logFail, logInfo } from "../../Tests/helper.logs.js";
import globalErrorHandler from "./handlers/error.handler.js";
import { env } from "../../configs/env.config.js";
import { rateLimiter } from "./middlewares/rate_limiter.middleware.js";

dotenv.config();
const app = express();

app.use(express.json());
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin.includes("localhost") ||
        origin.includes("192.168.") ||
        origin.includes("nexuspcai.vercel.app")
      ) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy violation"));
      }
    },
    credentials: true,
  }),
);

app.use((req, res, next) => {
  const isDevMode = env.NODE_ENV !== "production";

  const start = Date.now();

  const time = new Date().toLocaleTimeString();
  if (isDevMode)
    logInfo(
      "Handling Request",
      `[${time}] | ${req.method} | ${req.originalUrl} | ${JSON.stringify(req.body)}`,
    );

  res.on("error", (err) => {
    if (isDevMode)
      logFail(
        `[HTTP ERROR] ${req.method},${req.originalUrl},${res.statusCode}, Error: ${err}`,
      );
  });
  res.on("finish", () => {
    if (isDevMode) {
      const duration = Date.now() - start;
      const endTime = new Date().toLocaleTimeString();
      logInfo(
        "Outgoing Reqeust",
        `[${endTime}] | ${req.method} | ${req.originalUrl} | ${res.statusCode}  | ${duration}ms`,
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

app.use((req, res, next) => {
  const err: any = new Error(
    `Route ${req.method} ${req.originalUrl} not found.`,
  );
  err.status = 404;
  next(err); // 👈 Hands it to globalErrorHandler!
});
// app.use(
//   (
//     err: any,
//     req: express.Request,
//     res: express.Response,
//     next: express.NextFunction,
//   ) => {
//     console.error(
//       `[CRITICAL ERROR] ${req.method} ${req.url}:`,
//       err.stack || err.message,
//     );

//     return normalResponse(res, err.status || 500, {
//       success: false,
//       msg: err.message || "An unexpected server error occurred.",
//       data: null,
//     });
//   },
// );
app.use(globalErrorHandler);
export default app;
