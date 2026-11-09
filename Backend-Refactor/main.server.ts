import dotenv from "dotenv";
import http, { Server } from "http";
import app from "./src/server/app.js";
import { EnvVarCheck, PORT } from "./configs/env.config.js";
dotenv.config();

try {
  await EnvVarCheck();
} catch (err: any) {
  throw err;
}

const server: Server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`[SERVER] Running on http://localhost:${PORT}`);
});
