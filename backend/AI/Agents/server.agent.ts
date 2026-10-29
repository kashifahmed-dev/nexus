import app from "./app.agent.js";
import dotenv from "dotenv";
import http, { Server } from "http";

dotenv.config();


const PORT: number = Number(process.env.PORT_AGENT) || 4200;

const server: Server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`[SERVER] Running on http://localhost:${PORT}`);
});
