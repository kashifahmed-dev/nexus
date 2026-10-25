import { spawn, SpawnOptions } from "child_process";
import { BrowserWindow } from "electron";
import net from "node:net";

const PIPE_NAME = "\\\\.\\pipe\\NexusAgentPipe";
let pipeSocket: net.Socket | null = null;
let isConnected = false;
let retryTimeout: NodeJS.Timeout | null = null;
let pendingResolver: ((value: string) => void) | null = null;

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
  socket.on("error", () => onDisconnection());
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
