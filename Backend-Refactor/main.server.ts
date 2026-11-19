import dotenv from "dotenv";
import http, { Server } from "http";
import app from "./src/server/app.js";
import { PORT } from "./configs/env.config.js";
import { logInfo } from "./Tests/helper.logs.js";
import { WebSocketService } from "./src/services/websocket/websocket.main.service.js";
dotenv.config();
logInfo("SERVER", "Starting the server ....");
const server: Server = http.createServer(app);
WebSocketService.init(server);
server.listen(PORT, () => {
  // console.log(`[SERVER] Running on http://localhost:${PORT}`);
  logInfo("Main Server", "Running...");
});
