import { useAuthStore } from "@/store/userData.store";
import { EventCallback, WSInboundEvent, WSOutboundPayload } from "./types";

class WebSocketClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<EventCallback>>();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private shouldRestart: boolean = true;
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
      console.log(
        "Authenticating wtih server with token: " + token.slice(0, 10) + " ...",
      );
      this.send({ type: "auth", token });
    };

    this.ws.onmessage = (event) => {
      try {
        const payload: WSInboundEvent = JSON.parse(event.data);
        console.log(payload);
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
      this.ws = null;
      if (!this.reconnectTimer && this.shouldRestart) {
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 3000);
      }
    };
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

  public disconnect(shouldReconnect: boolean) {
    console.log("websocket disconnected");
    this.shouldRestart = shouldReconnect;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) this.ws.close();
    this.ws = null;
  }
}

export const wsService = new WebSocketClient();
