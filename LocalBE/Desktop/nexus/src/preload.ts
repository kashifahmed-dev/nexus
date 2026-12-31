import { contextBridge, ipcRenderer } from "electron";
import { NexusSettings, NexusStatusPayload, UpdateStatus } from "./Types";

contextBridge.exposeInMainWorld("nexusAPI", {
  onLog: (callback: (log: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, log: string) =>
      callback(log);
    ipcRenderer.on("nexus-log", handler);
    return () => {
      ipcRenderer.removeListener("nexus-log", handler);
    };
  },
  onStatusChange: (callback: (status: NexusStatusPayload) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      status: NexusStatusPayload,
    ) => callback(status);
    ipcRenderer.on("nexus-status-changed", handler);
    return () => {
      ipcRenderer.removeListener("nexus-status-changed", handler);
    };
  },
  pairWithCode: (code: string) => ipcRenderer.invoke("nexus-pair", code),
  getNexusStatus: () => ipcRenderer.invoke("nexus-status"),
  unpair: () => ipcRenderer.invoke("nexus-unpair"),
  toggleService: () => ipcRenderer.invoke("nexus-toggle-service"),
  lockDevice: () => ipcRenderer.invoke("nexus-lock-device"),
  unlockDevice: (pin: string, requestId?: string) =>
    ipcRenderer.invoke("nexus-unlock-device", pin, requestId),
  cancelRequest: (requestId: string) =>
    ipcRenderer.invoke("nexus-cancel-request", requestId),
  startAgent: () => ipcRenderer.invoke("nexus-start-agent"),
  getSettings: () => ipcRenderer.invoke("nexus-get-settings"),
  updateSettings: (partial: Partial<NexusSettings>) =>
    ipcRenderer.invoke("nexus-update-settings", partial),
  checkForUpdates: () => ipcRenderer.invoke("nexus-check-updates"),
  openUpdateDownload: () => ipcRenderer.invoke("nexus-open-update"),
  getUpdateStatus: () => ipcRenderer.invoke("nexus-get-update-status"),
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      status: UpdateStatus,
    ) => callback(status);
    ipcRenderer.on("nexus-update-status", handler);
    return () => {
      ipcRenderer.removeListener("nexus-update-status", handler);
    };
  },
});
