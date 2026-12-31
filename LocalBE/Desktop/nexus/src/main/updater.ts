import { app, BrowserWindow, shell } from "electron";

const LATEST_JSON_URL =
  "https://github.com/kashifahmed-dev/nexus/releases/latest/download/latest.json";

export interface LatestManifest {
  version: string; // Electron app version (nexus-setup.exe)
  serviceVersion: string; // C# service version (nexus-service-setup.exe)
  appUrl: string;
  serviceUrl: string;
  notes?: string;
}

export interface UpdateStatus {
  state: "idle" | "checking" | "up-to-date" | "available" | "error";
  kind?: "app" | "service";
  version?: string;
  url?: string;
  notes?: string;
  error?: string;
}

let status: UpdateStatus = { state: "idle" };
let lastChecked = 0;
let currentServiceVersion: string | null = null;

export const setCurrentServiceVersion = (version?: string) => {
  if (!version) return;
  currentServiceVersion = version;
  if (
    status.state === "available" &&
    status.kind === "service" &&
    status.version &&
    !isNewer(status.version, version)
  ) {
    status = { state: "up-to-date", version: `v${app.getVersion()}` };
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send("nexus-update-status", status);
      }
    }
  }
};

const isNewer = (remote: string, current: string) => {
  const p = (v: string) => v.replace(/^v/i, "").split(".").map(Number);
  const [r1 = 0, r2 = 0, r3 = 0] = p(remote);
  const [c1 = 0, c2 = 0, c3 = 0] = p(current);
  return r1 !== c1 ? r1 > c1 : r2 !== c2 ? r2 > c2 : r3 > c3;
};

export const getUpdateStatus = () => status;

export const checkForUpdates = async (
  win?: BrowserWindow | null,
  force = false,
) => {
  if (!force && Date.now() - lastChecked < 60 * 60 * 1000) return status;
  lastChecked = Date.now();
  status = { state: "checking" };
  win?.webContents.send("nexus-update-status", status);

  try {
    const res = await fetch(LATEST_JSON_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LatestManifest;
    const current = app.getVersion();
    const currentService = currentServiceVersion ?? current;

    if (isNewer(data.version, current)) {
      status = {
        state: "available",
        kind: "app",
        version: `v${data.version}`,
        url: data.appUrl,
        notes: data.notes,
      };
    } else if (isNewer(data.serviceVersion, currentService)) {
      status = {
        state: "available",
        kind: "service",
        version: `v${data.serviceVersion}`,
        url: data.serviceUrl,
        notes: data.notes,
      };
    } else {
      status = { state: "up-to-date", version: `v${current}` };
    }
  } catch (err) {
    status = {
      state: "error",
      error: err instanceof Error ? err.message : "Check failed",
    };
  }

  win?.webContents.send("nexus-update-status", status);
  return status;
};

export const openUpdateDownload = () => {
  if (status.url) void shell.openExternal(status.url);
};
