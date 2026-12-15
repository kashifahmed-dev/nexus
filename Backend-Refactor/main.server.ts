import { logAbsoluteFail, logInfo } from "./Tests/helper.logs.js";
import dotenv from "dotenv";
import http, { Server } from "http";
import app from "./src/server/app.js";
import { PORT } from "./configs/env.config.js";
import { WebSocketService } from "./src/services/websocket/websocket.main.service.js";
dotenv.config();
const server: Server = http.createServer(app);
WebSocketService.init(server);
server.listen(PORT, () => {
  logInfo("Main Server", "Server is Alive and Running...");
  logInfo("Main Server", "PORT: " + PORT);
});
