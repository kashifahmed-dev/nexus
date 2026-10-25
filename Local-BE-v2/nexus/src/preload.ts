import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("nexusAPI", {
  onLog: (callback: (log: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, log: string) =>
      callback(log);
    ipcRenderer.on("nexus-log", handler);
    return () => {
      ipcRenderer.removeListener("nexus-log", handler);
    };
  },
  pairWithCode: (code: string) => ipcRenderer.invoke("nexus-pair", code),
  getNexusStatus: () => ipcRenderer.invoke("nexus-status"),
  getNewCode: () => ipcRenderer.invoke("nexus-new_code"),
  unpair: () => ipcRenderer.invoke("nexus-unpair"),
  toggleService: () => ipcRenderer.invoke("nexus-toggle-service"),
});
