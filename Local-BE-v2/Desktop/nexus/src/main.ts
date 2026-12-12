import {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  Tray,
  Menu,
  nativeImage,
} from "electron";
import path from "node:path";
import started from "electron-squirrel-startup";
import fs from "fs";
import {
  initPipeClient,
  sendPipeRequest,
  startCompanionAgent,
  stopCompanionAgent,
} from "./helpers";
import { NexusSettings } from "./Types";
if (started) {
  app.quit();
}

if (process.platform === "win32") {
  app.setAppUserModelId("com.nexus.desktop");
}
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.exit(0);
} else {
  app.on("second-instance", () => {
    // If user clicked desktop icon while app was hidden in tray, pop it up!
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });
}
const getAppIcon = () => {
  const possiblePaths = [
    path.join(process.resourcesPath, "nexus-main-icon.png"),
    path.resolve(__dirname, "../../assets/nexus-main-icon.png"),
    path.resolve(__dirname, "../assets/nexus-main-icon.png"),
  ];
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return nativeImage.createFromPath(p);
    }
  }
  return nativeImage.createEmpty();
};

const createWindow = () => {
  // Create the browser window.
  const appIcon = getAppIcon();
  const isHidden = process.argv.includes("--hidden");
  const win = new BrowserWindow({
    show: !isHidden,
    width: 960,
    height: 740,
    minWidth: 820,
    maxWidth: 960,
    minHeight: 680,
    maxHeight: 740,
    maximizable: false,

    icon: appIcon,
    webPreferences: {
      devTools: !app.isPackaged,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  mainWindow = win;

  // Handle window close -> hide to system tray instead of quitting
  win.on("close", (event) => {
    if (!isQuitting && currentSettings.minimizeToTray) {
      event.preventDefault();
      win.hide();
      return false;
    }
  });

  // Setup System Tray if not created yet
  if (!tray) {
    const trayIcon = appIcon.isEmpty()
      ? nativeImage.createEmpty()
      : appIcon.resize({ width: 16, height: 16 });
    tray = new Tray(trayIcon);
    tray.setToolTip("Nexus Desktop Companion");

    const contextMenu = Menu.buildFromTemplate([
      {
        label: "Open Nexus",
        click: () => {
          win.show();
          win.focus();
        },
      },
      {
        label: "Web Dashboard",
        click: () => {
          shell.openExternal("https://nexuspcai.vercel.app");
        },
      },
      { type: "separator" },
      {
        label: "Quit Nexus",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);

    tray.setContextMenu(contextMenu);

    tray.on("click", () => {
      if (win.isVisible()) {
        win.hide();
      } else {
        win.show();
        win.focus();
      }
    });

    tray.on("double-click", () => {
      win.show();
      win.focus();
    });
  }

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open the DevTools.
  if (!app.isPackaged) {
    win.webContents.openDevTools();
  }

  // External links ko user ke default browser me open karo (Electron ke andar nahi):
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http:") || url.startsWith("https:")) {
      shell.openExternal(url);
      return { action: "deny" }; // Electron window me load hona block kar do
    }
    return { action: "allow" };
  });
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.setPath("userData", path.join(app.getPath("appData"), "NexusDesktopApp"));
const DEFAULT_SETTINGS: NexusSettings = {
  autoStart: true,
  startMinimized: true,
  minimizeToTray: true,
  autoUpdate: false,
};

let currentSettings: NexusSettings = { ...DEFAULT_SETTINGS };
const getSettingsPath = () =>
  path.join(app.getPath("userData"), "settings.json");

export const loadSettings = (): NexusSettings => {
  const settingsPath = getSettingsPath();
  let merged: NexusSettings = { ...DEFAULT_SETTINGS };
  const hasSavedFile = fs.existsSync(settingsPath);

  if (hasSavedFile) {
    try {
      const parsed = JSON.parse(
        fs.readFileSync(settingsPath, "utf8"),
      ) as Partial<NexusSettings>;
      merged = { ...DEFAULT_SETTINGS, ...parsed };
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

  return merged;
};

const applyLoginItemSettings = (settings: NexusSettings) => {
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

const saveSettings = (partial: Partial<NexusSettings>): NexusSettings => {
  currentSettings = { ...currentSettings, ...partial };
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
const registerIPCHandler = () => {
  ipcMain.handle("nexus-ping", () => sendPipeRequest("PING"));
  ipcMain.handle("nexus-unpair", () => sendPipeRequest("UNPAIR"));
  ipcMain.handle("nexus-toggle-service", () =>
    sendPipeRequest("TOGGLE_SERVICE"),
  );
  ipcMain.handle("nexus-pair", (_event, code: string) =>
    sendPipeRequest(`SEND_CODE ${code}`, 6000),
  );
  ipcMain.handle("nexus-status", () => sendPipeRequest("STATUS"));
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
};
app.whenReady().then(() => {
  currentSettings = loadSettings();
  if (app.isPackaged) {
    Menu.setApplicationMenu(null);
  }
  registerIPCHandler();
  initPipeClient();
  createWindow();

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  stopCompanionAgent();
});

// Do not quit when windows are closed if tray is running
app.on("window-all-closed", () => {
  if (isQuitting || !currentSettings.minimizeToTray) {
    isQuitting = true;
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
