import { useAuthStore } from "@/store/userData.store";
import { EventCallback, WSInboundEvent, WSOutboundPayload } from "./types";

class WebSocketClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<EventCallback>>();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private shouldRestart: boolean = true;
  private pingTimer: NodeJS.Timeout | null = null;
  public connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const token = useAuthStore.getState().token;
    if (!token) {
      this.shouldRestart = true;
      return;
    }

    const url = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3100";
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.send({ type: "auth", token });
      this.startPing();
    };
    this.ws.onmessage = (event) => {
      try {
        const payload: WSInboundEvent = JSON.parse(event.data);

        const callbacks = this.listeners.get(payload.type);
        if (callbacks) {
          callbacks.forEach((cb) => cb(payload));
        }
      } catch (err) {
        console.error("[WS] Failed to parse message:", err);
      }
    };

    this.ws.onclose = () => {
      console.warn("[WS] Disconnected from server");
      this.stopPing();
      this.ws = null;
      if (!this.reconnectTimer && this.shouldRestart) {
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 3000);
      }
    };
  }
  private startPing() {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      this.send({ type: "ping" }); // Ensure "ping" is included in your WSOutboundPayload type
    }, 25000);
  }
  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }
  public on<K extends WSInboundEvent["type"]>(
    type: K,
    callback: (event: Extract<WSInboundEvent, { type: K }>) => void,
  ) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    const set = this.listeners.get(type)!;
    set.add(callback as EventCallback);

    return () => {
      set.delete(callback as EventCallback);
    };
  }

  public send(payload: WSOutboundPayload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public disconnect() {
    this.stopPing();
    this.shouldRestart = false;
    if (!this.ws && !this.reconnectTimer) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    if (this.ws) this.ws.close();
    this.ws = null;
  }
}

export const wsService = new WebSocketClient();
