import { spawn } from "child_process";
import { app } from "electron";
import net from "node:net";
import path from "node:path";
import fs from "node:fs";
import { exec } from "node:child_process";

const PIPE_NAME = "\\\\.\\pipe\\NexusAgentPipe";
let pipeSocket: net.Socket | null = null;
let isConnected = false;
let retryTimeout: NodeJS.Timeout | null = null;
let pendingResolver: ((value: string) => void) | null = null;

export const initPipeClient = () => {
  if (app.isPackaged) {
    startCompanionAgent();
  }
  if (pipeSocket) {
    pipeSocket.destroy();
    pipeSocket = null;
  }
  const socket = net.createConnection(PIPE_NAME);
  pipeSocket = socket;
  socket.on("connect", () => {
    console.log("Socket Connected");
    isConnected = true;
    if (retryTimeout) {
      clearTimeout(retryTimeout);
      retryTimeout = null;
    }
  });
  socket.on("data", (data) => {
    const text = data.toString().trim();
    if (pendingResolver) {
      const resolve = pendingResolver;
      pendingResolver = null;
      resolve(text);
    }
  });

  const onDisconnection = () => {
    isConnected = false;
    pendingResolver = null;
    if (!retryTimeout) {
      retryTimeout = setTimeout(() => {
        retryTimeout = null;
        console.log("[PIPE]: 🔄 Retrying connection to Nexus Agent...");
        initPipeClient();
      }, 1500);
    }
  };
  socket.on("error", (err) => {
    console.warn("[PIPE] Socket:", err?.message);
    onDisconnection();
  });
  socket.on("close", () => onDisconnection());
};
export const sendPipeRequest = (
  cmd: string,
  timeoutMs: number = 2000,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!isConnected || !pipeSocket || pipeSocket.destroyed) {
      return reject(new Error("Nexus Agent Offline"));
    }

    const timer = setTimeout(() => {
      pendingResolver = null;
      reject(new Error("Pipe request timed out"));
    }, timeoutMs);
    pendingResolver = (val: string) => {
      clearTimeout(timer);
      resolve(val);
    };
    pipeSocket.write(cmd + "\n", (err) => {
      if (err) {
        clearTimeout(timer);
        pendingResolver = null;
        reject(err);
      }
    });
  });
};

export const startCompanionAgent = () => {
  // 1. In production, trigger the elevated Scheduled Task (ZERO UAC prompt)
  exec('schtasks /run /tn "NexusAgent"', (taskErr) => {
    if (taskErr) {
      // 2. Fallback to direct spawn if scheduled task does not exist (e.g. during development)
      const possiblePaths = [
        path.join(process.resourcesPath, "nexus-agent.exe"),
        path.join(process.resourcesPath, "resources", "nexus-agent.exe"),
        path.resolve(__dirname, "../../companion/dist/nexus.exe"),
        path.resolve(__dirname, "../../companion/dist/nexus-agent.exe"),
      ];
      const agentExe = possiblePaths.find((p) => fs.existsSync(p));
      if (agentExe) {
        console.log(
          "[AGENT] Fallback: Starting companion daemon directly from:",
          agentExe,
        );
        const child = spawn(agentExe, ["--service"], {
          detached: true,
          stdio: "ignore",
          windowsHide: true,
        });
        child.unref();
      } else {
        console.warn(
          "[AGENT] Companion executable not found in:",
          possiblePaths,
        );
      }
    } else {
      console.log("[AGENT] Successfully triggered elevated task 'NexusAgent'");
    }
  });
};

export const stopCompanionAgent = () => {
  // Gracefully stop the background agent daemon
  if (pipeSocket && !pipeSocket.destroyed) {
    try {
      pipeSocket.write("STOP\n");
    } catch {}
  }
};
