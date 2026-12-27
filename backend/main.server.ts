import { logAbsoluteFail, logInfo } from "./src/utils/helper.logs.js";
import dotenv from "dotenv";
import http, { Server } from "http";
import app from "./src/server/app.js";
import { EnvVarCheck, PORT } from "./configs/env.config.js";
import { WebSocketService } from "./src/services/websocket/websocket.main.service.js";
dotenv.config();
const server: Server = http.createServer(app);
await EnvVarCheck();
WebSocketService.init(server);
server.listen(PORT, () => {
  logInfo("Main Server", "Server is Alive and Running...");
  logInfo("Main Server", "PORT: " + PORT);
});
process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]:", err);
});
