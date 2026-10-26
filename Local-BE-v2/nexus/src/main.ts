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
import { initPipeClient, sendPipeRequest, stopCompanionAgent } from "./helpers";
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
  app.quit();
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
    width: 720,
    height: 580,
    maxWidth: 800,
    minWidth: 700,
    minHeight: 500,
    maxHeight: 700,
    icon: appIcon,
    webPreferences: {
      devTools: false, //Uncomment this one before compilation into package file
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  mainWindow = win;

  // Handle window close -> hide to system tray instead of quitting
  win.on("close", (event) => {
    if (!isQuitting) {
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
  //background node handlers//
  initPipeClient();

  ipcMain.handle("nexus-ping", async () => {
    return await sendPipeRequest("PING");
  });

  ipcMain.handle("nexus-unpair", async () => {
    return await sendPipeRequest("UNPAIR");
  });
  ipcMain.handle("nexus-toggle-service", async () => {
    return await sendPipeRequest("TOGGLE_SERVICE");
  });
  ipcMain.handle("nexus-pair", async (_event, code: string) => {
    return await sendPipeRequest(`SEND_CODE ${code}`, 6000);
  });
  ipcMain.handle("nexus-status", async () => {
    return await sendPipeRequest("STATUS");
  });
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.setPath("userData", path.join(app.getPath("appData"), "NexusDesktopApp"));

app.whenReady().then(() => {
  Menu.setApplicationMenu(null); // Uncomment on compilation please 🙏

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
  if (isQuitting) {
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
