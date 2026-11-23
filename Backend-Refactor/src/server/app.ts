import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import authRoutes from "./routes/auth.route.js";
import deviceRoutes from "./routes/device.routes.js";
import { normalResponse } from "./helpers/response.helper.js";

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
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(
      `[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`,
    );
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
app.get("/api/health", async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Health check successful",
    data: null,
  });
});

// --- 2. TEST ROUTES ---
app.post("/api/test/tool", async (req, res) => {
  try {
    const { allTools } = await import("../AI/Tools/main.tool.js");
    const { toolName, args } = req.body;
    const userId = "6ad1b5dd794761c0ce9913c9";
    const deviceId = "6aef187f8db9a2da7b351cb5";
    const ctx = { runId: `test_${Date.now()}`, userId, deviceId };
    const tool = (allTools as any)[toolName];
    if (!tool) {
      return res.status(404).json({ error: `Tool '${toolName}' not found` });
    }
    const result = await tool.callFunc(args, ctx);
    return res.status(200).json({ success: true, result });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// MAIN ROUTES...

app.use("/api/auth", authRoutes);
app.use("/api/devices", deviceRoutes);
app.use((req, res) => {
  return normalResponse(res, 404, {
    success: false,
    msg: `Route ${req.method} ${req.originalUrl} not found.`,
    data: null,
  });
});
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error(
      `[CRITICAL ERROR] ${req.method} ${req.url}:`,
      err.stack || err.message,
    );

    return normalResponse(res, err.status || 500, {
      success: false,
      msg: err.message || "An unexpected server error occurred.",
      data: null,
    });
  },
);

export default app;
