import dotenv from "dotenv";
import http, { Server } from "http";
import app from "./src/server/app.js";
import { EnvVarCheck } from "./configs/env.config.js";
dotenv.config();

try {
  await EnvVarCheck();
} catch (err: any) {
  throw err;
}
const PORT: number = Number(process.env.PORT) || 3100;

const server: Server = http.createServer(app);
// WebSocketService.init(server);
// initWebsocket(server);

server.listen(PORT, () => {
  console.log(`[SERVER] Running on http://localhost:${PORT}`);
});
