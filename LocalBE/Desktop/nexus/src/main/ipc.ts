import { ipcMain } from "electron";
import {
  isPipeConnected,
  sendPipeRequest,
  startCompanionAgent,
} from "../helpers";
import { currentSettings, saveSettings } from "./settings";
import { NexusSettings } from "../Types";
import {
  checkForUpdates,
  downloadAndInstallUpdate,
  getUpdateStatus,
} from "./updater";

export const registerIPCHandler = () => {
  ipcMain.handle("nexus-ping", () => sendPipeRequest("PING"));
  ipcMain.handle("nexus-unpair", () => sendPipeRequest("UNPAIR"));
  ipcMain.handle("nexus-toggle-service", () =>
    sendPipeRequest("TOGGLE_SERVICE"),
  );
  ipcMain.handle("nexus-lock-device", () => sendPipeRequest("LOCK_DEVICE"));
  ipcMain.handle("nexus-unlock-device", (_event, pin: string) =>
    sendPipeRequest(`UNLOCK_DEVICE ${pin}`, 12000),
  );
  ipcMain.handle("nexus-pair", (_event, code: string) =>
    sendPipeRequest(`SEND_CODE ${code}`, 6000),
  );
  ipcMain.handle("nexus-status", () => {
    if (!isPipeConnected()) {
      return JSON.stringify({
        isConnected: false,
        isCloudConnected: false,
        isAdmin: false,
      });
    }
    return sendPipeRequest("STATUS");
  });
  ipcMain.handle("nexus-start-agent", () => {
    // force=true bypasses 10s cooldown when the user manually clicks Start Agent
    startCompanionAgent(true);
    return true;
  });
  ipcMain.handle("nexus-get-settings", () => currentSettings);
  ipcMain.handle(
    "nexus-update-settings",
    (_event, partial: Partial<NexusSettings>) => saveSettings(partial),
  );
  ipcMain.handle("nexus-check-updates", () => checkForUpdates());
  ipcMain.handle("nexus-install-update", () => downloadAndInstallUpdate());
  ipcMain.handle("nexus-get-update-status", () => getUpdateStatus());
};
