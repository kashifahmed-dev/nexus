import WebSocket from "ws";
import { WebSocketService } from "./websocket.main.service.js";
import { BaseWSSession } from "./BaseSession.js";
import { frontendActionHandlers } from "./helpers/ws.frontend.helper.js";
import { userClients } from "../../stores/ws.store.js";
import { isDevMode } from "../../../configs/env.config.js";
import { logInfo } from "../../utils/helper.logs.js";

export class ClientSession extends BaseWSSession {
  constructor(ws: WebSocket, userId: string) {
    super(ws, userId);
    this.init();
  }
  // Share property in the react frontend which let the tabs in sync (todo)

  protected override async onMessage(data: any): Promise<void> {
    try {
      const parsed = JSON.parse(data.toString());

      const handler =
        frontendActionHandlers[
          parsed.type as keyof typeof frontendActionHandlers
        ];
      if (!handler) {
        console.warn(`[ClientSession] Unknown action: ${parsed.type}`);
        return;
      }
      await handler(this, parsed);
    } catch (err: any) {
      console.error(
        "[ClientSession] Invalid JSON or message error:",
        err.message,
      );
    }
  }

  protected async init() {
    let tabs = userClients.get(this.userId);
    if (!tabs) {
      tabs = new Set();
      userClients.set(this.userId, tabs);
    }
    tabs.add(this);
    this.send({ type: "PairingSuccess" });

    // Immediately push live device list on client tab connection / page refresh!
    try {
      const devices = await WebSocketService.GetDevices(this.userId);
      this.send({
        type: "device_list",
        devices,
      });
    } catch (err) {
      console.error("[WS] Error sending initial device_list to tab:", err);
    }
  }

  protected onClose() {
    if (isDevMode) logInfo("WS", `Web Client Disconected (${this.userId})`);
    const tabs = userClients.get(this.userId);
    if (tabs) {
      tabs.delete(this);
      if (tabs.size === 0) {
        userClients.delete(this.userId);
      }
    }
  }
}
