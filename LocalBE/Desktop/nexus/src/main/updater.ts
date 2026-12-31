import { app, BrowserWindow } from "electron";
import { spawn } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { UpdateStatusPayload } from "../Types";
import { currentSettings } from "./settings";

const GITHUB_LATEST_RELEASE_URL =
  "https://api.github.com/repos/kashifahmed-dev/nexus/releases/latest";
const INSTALLER_ASSET_NAME = "nexus-setup.exe";

let latestStatus: UpdateStatusPayload = { state: "idle" };
let activeDownload = false;
let targetWindow: BrowserWindow | null = null;
let cachedDownloadUrl: string | null = null;
let cachedVersion: string | null = null;

const parseSemver = (v: string): [number, number, number] => {
  const cleaned = v.trim().replace(/^v/i, "").split("-")[0];
  const parts = cleaned.split(".").map((n) => parseInt(n, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
};

const isNewerVersion = (remote: string, current: string): boolean => {
  const [rMaj, rMin, rPat] = parseSemver(remote);
  const [cMaj, cMin, cPat] = parseSemver(current);
  if (rMaj !== cMaj) return rMaj > cMaj;
  if (rMin !== cMin) return rMin > cMin;
  return rPat > cPat;
};

const emitUpdateStatus = (payload: UpdateStatusPayload) => {
  latestStatus = payload;
  if (targetWindow && !targetWindow.isDestroyed()) {
    targetWindow.webContents.send("nexus-update-status", payload);
  }
};

export const getUpdateStatus = (): UpdateStatusPayload => latestStatus;

const httpsGetJson = <T>(url: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": `NexusDesktop/${app.getVersion()}`,
          Accept: "application/vnd.github+json",
        },
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          httpsGetJson<T>(res.headers.location).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`GitHub API returned HTTP ${res.statusCode}`));
          return;
        }
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(body) as T);
          } catch {
            reject(new Error("Invalid response from GitHub Releases."));
          }
        });
      },
    );
    req.setTimeout(15000, () => {
      req.destroy(new Error("Update check timed out."));
    });
    req.on("error", reject);
  });

const downloadFileWithRedirects = (
  url: string,
  destPath: string,
  onProgress: (percent: number) => void,
  redirectsLeft = 5,
): Promise<void> =>
  new Promise((resolve, reject) => {
    if (redirectsLeft <= 0) {
      reject(new Error("Too many redirects while downloading update."));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": `NexusDesktop/${app.getVersion()}`,
        },
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          downloadFileWithRedirects(
            res.headers.location,
            destPath,
            onProgress,
            redirectsLeft - 1,
          ).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Download failed (HTTP ${res.statusCode}).`));
          return;
        }

        const total = parseInt(res.headers["content-length"] || "0", 10);
        let downloaded = 0;
        let lastPct = -1;

        const out = fs.createWriteStream(destPath);
        res.on("data", (chunk: Buffer) => {
          downloaded += chunk.length;
          if (total > 0) {
            const pct = Math.min(100, Math.round((downloaded / total) * 100));
            if (pct !== lastPct) {
              lastPct = pct;
              onProgress(pct);
            }
          }
        });
        res.pipe(out);
        out.on("finish", () => {
          out.close(() => resolve());
        });
        out.on("error", (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      },
    );
    req.setTimeout(60000, () => {
      req.destroy(new Error("Download timed out."));
    });
    req.on("error", (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });

export const checkForUpdates = async (): Promise<UpdateStatusPayload> => {
  if (activeDownload) return latestStatus;

  emitUpdateStatus({ state: "checking" });
  try {
    const release = await httpsGetJson<{
      tag_name?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    }>(GITHUB_LATEST_RELEASE_URL);

    const tag = (release.tag_name || "").trim();
    const currentVersion = app.getVersion();
    const asset = release.assets?.find(
      (a) => a.name?.toLowerCase() === INSTALLER_ASSET_NAME,
    );

    if (!tag || !asset?.browser_download_url) {
      const payload: UpdateStatusPayload = {
        state: "up-to-date",
        version: `v${currentVersion}`,
      };
      emitUpdateStatus(payload);
      return payload;
    }

    if (isNewerVersion(tag, currentVersion)) {
      cachedDownloadUrl = asset.browser_download_url;
      cachedVersion = tag.startsWith("v") ? tag : `v${tag}`;
      const payload: UpdateStatusPayload = {
        state: "available",
        version: cachedVersion,
      };
      emitUpdateStatus(payload);
      return payload;
    }

    cachedDownloadUrl = null;
    cachedVersion = null;
    const payload: UpdateStatusPayload = {
      state: "up-to-date",
      version: `v${currentVersion}`,
    };
    emitUpdateStatus(payload);
    return payload;
  } catch (err: unknown) {
    const payload: UpdateStatusPayload = {
      state: "error",
      error:
        err instanceof Error ? err.message : "Failed to check for updates.",
    };
    emitUpdateStatus(payload);
    return payload;
  }
};

export const downloadAndInstallUpdate = async (): Promise<boolean> => {
  if (activeDownload) return false;

  if (!cachedDownloadUrl) {
    const checked = await checkForUpdates();
    if (checked.state !== "available" || !cachedDownloadUrl) {
      return false;
    }
  }

  activeDownload = true;
  const version = cachedVersion || "latest";
  const tempInstaller = path.join(os.tmpdir(), `nexus-setup-${version}.exe`);

  emitUpdateStatus({ state: "downloading", version, progress: 0 });
  try {
    await downloadFileWithRedirects(cachedDownloadUrl, tempInstaller, (pct) => {
      emitUpdateStatus({ state: "downloading", version, progress: pct });
    });

    emitUpdateStatus({ state: "installing", version, progress: 100 });

    const child = spawn(
      tempInstaller,
      [
        "/VERYSILENT",
        "/SUPPRESSMSGBOXES",
        "/NORESTART",
        "/CLOSEAPPLICATIONS",
        "/RESTARTAPPLICATIONS",
      ],
      {
        detached: true,
        stdio: "ignore",
      },
    );
    child.unref();

    setTimeout(() => {
      app.quit();
    }, 600);
    return true;
  } catch (err: unknown) {
    activeDownload = false;
    emitUpdateStatus({
      state: "error",
      version,
      error:
        err instanceof Error ? err.message : "Failed to download update.",
    });
    return false;
  }
};

export const initAutoUpdater = (win: BrowserWindow) => {
  targetWindow = win;
  if (!currentSettings.autoUpdate) return;
  setTimeout(() => {
    void checkForUpdates();
  }, 5000);
};
