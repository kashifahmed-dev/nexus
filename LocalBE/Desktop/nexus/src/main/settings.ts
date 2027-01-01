import path from "node:path";
import { NexusSettings } from "../Types";
import fs from "node:fs";
import { app } from "electron";
const DEFAULT_NOTIFICATION_TOOLS = {
  terminal: true,
  capture_screen: true,
  launch_app: true,
  errors: true,
  general: true,
};
const DEFAULT_SETTINGS: NexusSettings = {
  autoStart: true,
  startMinimized: true,
  minimizeToTray: true,
  checkUpdates: true,
  notificationsEnabled: true,
  mutedUntil: null,
  notificationTools: { ...DEFAULT_NOTIFICATION_TOOLS },
};
export let currentSettings: NexusSettings = { ...DEFAULT_SETTINGS };
const getSettingsPath = () =>
  path.join(app.getPath("userData"), "settings.json");

export const loadSettings = () => {
  const settingsPath = getSettingsPath();
  let merged: NexusSettings = { ...DEFAULT_SETTINGS };
  const hasSavedFile = fs.existsSync(settingsPath);

  if (hasSavedFile) {
    try {
      const parsed = JSON.parse(
        fs.readFileSync(settingsPath, "utf8"),
      ) as Partial<NexusSettings>;
      merged = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        notificationTools: {
          ...DEFAULT_NOTIFICATION_TOOLS,
          ...parsed.notificationTools,
        },
      };
    } catch {}
  }

  // Reflect external changes if user disabled NexusDesktopApp in Task Manager -> Startup Apps
  if (
    app.isPackaged &&
    process.platform === "win32" &&
    hasSavedFile &&
    merged.autoStart
  ) {
    try {
      const loginInfo = app.getLoginItemSettings({
        path: process.execPath,
        args: merged.startMinimized ? ["--hidden"] : [],
      });
      if (!loginInfo.executableWillLaunchAtLogin) merged.autoStart = false;
    } catch {}
  }
  // applying settings
  currentSettings = merged;
  applyLoginItemSettings(currentSettings);
};

export const applyLoginItemSettings = (settings: NexusSettings) => {
  // Never modify HKCU\Run during local development (npm run start / dev)
  if (!app.isPackaged || process.platform !== "win32") return;

  if (settings.autoStart) {
    app.setLoginItemSettings({
      openAtLogin: true,
      enabled: true,
      name: "NexusDesktopApp", // Matches the Registry value name written by installer.iss
      path: process.execPath,
      args: settings.startMinimized ? ["--hidden"] : [],
    });
  } else {
    // Clear both --hidden and normal entries so Windows removes HKCU\Run\NexusDesktopApp reliably
    app.setLoginItemSettings({
      openAtLogin: false,
      name: "NexusDesktopApp",
      path: process.execPath,
      args: ["--hidden"],
    });
    app.setLoginItemSettings({
      openAtLogin: false,
      name: "NexusDesktopApp",
      path: process.execPath,
      args: [],
    });
  }
};

export const saveSettings = (
  partial: Partial<NexusSettings>,
): NexusSettings => {
  currentSettings = {
    ...currentSettings,
    ...partial,
    notificationTools: {
      ...DEFAULT_NOTIFICATION_TOOLS,
      ...currentSettings.notificationTools,
      ...partial.notificationTools,
    },
  };
  try {
    fs.mkdirSync(path.dirname(getSettingsPath()), { recursive: true });
    fs.writeFileSync(
      getSettingsPath(),
      JSON.stringify(currentSettings, null, 2),
      "utf8",
    );
  } catch (err) {
    console.error("[SETTINGS] Failed to save settings:", err);
  }
  applyLoginItemSettings(currentSettings);
  return currentSettings;
};
