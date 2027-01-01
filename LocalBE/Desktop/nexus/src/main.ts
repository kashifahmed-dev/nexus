import {
  app,
  BrowserWindow,
  shell,
  Menu,
  MenuItemConstructorOptions,
} from "electron";
import path from "node:path";
import started from "electron-squirrel-startup";

import { initPipeClient, stopCompanionAgent } from "./helpers";

import { currentSettings, loadSettings } from "./main/settings";
import { getAppIcon, initTray } from "./main/tray";
import { registerIPCHandler } from "./main/ipc";
import { checkForUpdates } from "./main/updater";
if (started) {
  app.quit();
}

if (process.platform === "win32") {
  app.setAppUserModelId("com.nexus.desktop");
}
let mainWindow: BrowserWindow | null = null;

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

const createWindow = () => {
  // Create the browser window.
  const appIcon = getAppIcon();
  const isHidden = process.argv.includes("--hidden");
  const win = new BrowserWindow({
    show: !isHidden,
    width: 640,
    height: 620,
    minWidth: 560,
    maxWidth: 680,
    minHeight: 540,
    maxHeight: 740,
    maximizable: false,

    icon: appIcon,
    webPreferences: {
      devTools: !app.isPackaged,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  mainWindow = win;
  const trayItems: MenuItemConstructorOptions[] = [
    {
      label: "Open Nexus",
      click: () => {
        win.show();
        win.focus();
        if (currentSettings.checkUpdates) {
          void checkForUpdates(win, false);
        }
      },
    },
    {
      label: "Web Dashboard",
      click: () => {
        shell.openExternal("https://nexuspcai.vercel.app/dashboard");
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
  ];
  initTray(win, trayItems, appIcon);
  if (currentSettings.checkUpdates) {
    setTimeout(() => void checkForUpdates(win, true), 5000);
  }
  // Handle window close -> hide to system tray instead of quitting
  win.on("close", (event) => {
    if (!isQuitting && currentSettings.minimizeToTray) {
      event.preventDefault();
      win.hide();
      return false;
    }
  });

  // Setup System Tray if not created yet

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

app.whenReady().then(() => {
  loadSettings();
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
