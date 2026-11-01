import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import testRoutes from "./routes/Tests.routes.js";

dotenv.config();
const app = express();

app.use(express.json());
app.use(
  cors({
    origin: ["https://nexuspcai.vercel.app", "http://localhost:3000"], // Frontend url should be here!
    credentials: true,
  }),
);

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
app.use("/api/test", testRoutes);

export default app;
