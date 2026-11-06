import express from "express";
import dotenv from "dotenv";
import chatRoutes from "./routes/chat.routes.js";
import deviceRoutes from "./routes/device.routes.js";
import cors from "cors";
import { connectDB } from "./db/connectDB.js";
import authRoutes from "./routes/auth.routes.js";
import testCmdRoutes from "./routes/TestCMD.routes.js";
import { userAuthentication } from "./middlewares/auth/authUserLogin.js";
import {
  revokeDeviceHandler,
  revokeSelfHandler,
} from "./services/websocket/websocket.main.service.js";
import { UserModel } from "./db/schema/user-schema.js";
import { generateToken, verifyToken } from "./services/jwt.service.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp";
import { createMcpServer } from "./mcp/mcp-instance.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";

connectDB();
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
    data: {
      lastAIMsg: "Hi there! What can I do for you?",
      lastCMD: "",
      terminal: "",
      terminalError: "",
    },
  });
});
app.use("/api/chat", chatRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/devices", userAuthentication, deviceRoutes);
app.post("/api/device/revoke-self", revokeSelfHandler);
app.delete("/api/device/revoke-self", revokeSelfHandler);
app.delete("/api/device/:deviceId", userAuthentication, revokeDeviceHandler);
app.use("/api/test-cmd", userAuthentication, testCmdRoutes);

//mcp-server
const mcpSessions = new Map<
  string,
  { server: McpServer; transport: StreamableHTTPServerTransport }
>();
// 1. Initial Handshake / Connection
app.use("/mcp/sse", async (req, res) => {
  const { token } = req.query;
  // console.log(token);
  if (!token) {
    return res.status(401).json({ message: "Token not found!" });
  }
  const verified = verifyToken(token as string);
  if (!verified.success || !verified.token?.userId) {
    return res.status(401).json({ message: "Invalid or expired token!" });
  }
  const userId = verified.token.userId;
  const transport = new StreamableHTTPServerTransport();
  const server = createMcpServer(userId);
  await server.connect(transport);
  if (transport.sessionId) {
    mcpSessions.set(transport.sessionId, { server, transport });
  }
  // Client ko initial SSE stream response bhejo
  await transport.handleRequest(req, res, req.body);
});
// 2. Incoming Tool Calls
app.post("/mcp/messages", async (req, res) => {
  const sessionId = req.query.sessionId as string;
  const session = mcpSessions.get(sessionId);
  if (!session) {
    return res.status(404).json({ message: "Session not found or expired!" });
  }
  await session.transport.handleRequest(req, res, req.body);
});
app.post(
  "/api/mcp/token/refresh",
  userAuthentication,
  async (req: any, res: any) => {
    const userId =
      req.userId ||
      (req.user && req.user._id ? req.user._id.toString() : "");
    if (!userId) {
      return res
        .status(401)
        .json({ success: false, message: "User not identified" });
    }
    const refreshToken = generateToken({ userId }, "10d");
    return res
      .status(200)
      .json({ success: true, refreshToken, message: "Refreshed Token" });
  },
);
export default app;
