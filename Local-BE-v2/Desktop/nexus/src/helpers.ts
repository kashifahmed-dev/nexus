import { spawn } from "child_process";
import { app, Notification } from "electron";
import net from "node:net";
import path from "node:path";
import fs from "node:fs";
import { exec } from "node:child_process";

const PIPE_NAME = "\\\\.\\pipe\\NexusAgentPipe";
let pipeSocket: net.Socket | null = null;
let isConnected = false;
let retryTimeout: NodeJS.Timeout | null = null;
let pendingResolver: ((value: string) => void) | null = null;
let pendingRejecter: ((err: Error) => void) | null = null;
let pipeQueue: Promise<void> = Promise.resolve();
const AGENT_LAUNCH_COOLDOWN_MS = 10000; // 10 seconds
let lastAgentLaunchAt = 0;

const HandleEvent = (text: string): boolean => {
  if (!text.startsWith("EVENT:")) return false;

  try {
    const evt = JSON.parse(text.slice("EVENT:".length));
    console.log(evt);
    switch (evt.type) {
      case "SCREEN_CAPTURED":
        showNotification(
          "Screen Captured",
          evt.data?.msg ?? "Nexus just captured your screen.",
        );
        break;

      case "TERMINAL": {
        const title = evt.data?.msg ?? "Using Terminal Command";
        const body = evt.data?.cmd ?? "";
        showNotification(title, body);
        break;
      }
      case "ERROR": {
        showNotification(
          "CRITICAL ERROR",
          evt?.data?.msg || "Something Went Wrong in Nexus Companion",
        );
        break;
      }
      case "LAUNCHING_APP": {
        const title = evt.data?.msg ?? "Launching the app";
        const body = evt.data?.targetApp;
        showNotification(title, body);
        break;
      }
      case "NOTIFICATION": {
        const title = evt.data?.msg ?? "Notification from Nexus";
        const body = evt.data ?? "No Data Defined";
        showNotification(title, body);
        break;
      }
    }
  } catch (err) {
    console.error("Failed to parse pipe event:", err);
  }

  return true;
};

export const initPipeClient = () => {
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
    const lines = data
      .toString()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const text of lines) {
      if (HandleEvent(text)) continue;

      if (pendingResolver) {
        const resolve = pendingResolver;
        pendingResolver = null;
        pendingRejecter = null;
        resolve(text);
      }
    }
  });

  const onDisconnection = () => {
    isConnected = false;
    pendingResolver = null;
    if (pendingRejecter) {
      const reject = pendingRejecter;
      pendingRejecter = null;
      reject(new Error("Nexus Pipe Disconnected"));
    }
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
    if (app.isPackaged) {
      startCompanionAgent(false);
    }
    onDisconnection();
  });
  socket.on("close", () => onDisconnection());
};
export const sendPipeRequest = (
  cmd: string,
  timeoutMs: number = 2000,
): Promise<string> => {
  // Serialize requests so concurrent polls (e.g. STATUS) never overwrite pendingResolver
  const execute = (): Promise<string> =>
    new Promise<string>((resolve, reject) => {
      if (!isConnected || !pipeSocket || pipeSocket.destroyed) {
        return reject(new Error("Nexus Pipe Offline"));
      }

      const timer = setTimeout(() => {
        pendingResolver = null;
        pendingRejecter = null;
        reject(new Error("Pipe request timed out"));
      }, timeoutMs);

      pendingResolver = (val: string) => {
        clearTimeout(timer);
        pendingRejecter = null;
        resolve(val);
      };
      pendingRejecter = (err: Error) => {
        clearTimeout(timer);
        pendingResolver = null;
        reject(err);
      };

      pipeSocket.write(cmd + "\n", (err) => {
        if (err) {
          clearTimeout(timer);
          pendingResolver = null;
          pendingRejecter = null;
          reject(err);
        }
      });
    });

  const queued: Promise<string> = pipeQueue.then(execute, execute);
  pipeQueue = queued.then(
    (): void => undefined,
    (): void => undefined,
  );
  return queued;
};

export const startCompanionAgent = (force: boolean = false): void => {
  // Elevated Sheduale task to run nexus agent service...
  const now = Date.now();
  if (!force && now - lastAgentLaunchAt < AGENT_LAUNCH_COOLDOWN_MS) return;
  lastAgentLaunchAt = now;
  exec('schtasks /run /tn "NexusAgent"', (taskErr) => {
    if (taskErr) {
      // Fallback to direct spawn if scheduled task does not exist (e.g. during development)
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
export function showNotification(title: string, bodyText: string) {
  new Notification({
    title,
    body: bodyText ?? "Your background process has finished running.",
  }).show();
}
