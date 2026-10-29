import express from "express";
import dotenv from "dotenv";
import cors from "cors";
dotenv.config();

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: ["*"], // For Everybody temporary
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
  console.log(req.ip);
  res.status(200).json({
    success: true,
    message: "Health check successful",
    data: {
      msg: "Agent Server is Online",
    },
  });
});
app.post("/v1/agent/:id", (req, res) => {
  const agentId = req.params.id; // e.g. Id1 => "terminal_expert"
  const { task, context } = req.body;
  return res.status(200).json({
    msg: `Agent Call for ${agentId}, task: ${task}, context: ${context}`,
  });
});

export default app;
