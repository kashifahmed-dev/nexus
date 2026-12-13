import {
  app,
  BrowserWindow,
  Menu,
  MenuItem,
  MenuItemConstructorOptions,
  nativeImage,
  shell,
  Tray,
} from "electron";
import fs from "node:fs";
import path from "node:path";
export let tray: Tray | null = null;
export const getAppIcon = () => {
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
export const initTray = (
  win: BrowserWindow,
  contextMenuArray: MenuItemConstructorOptions[],
) => {
  const appIcon = getAppIcon();
  if (!tray) {
    const trayIcon = appIcon.isEmpty()
      ? nativeImage.createEmpty()
      : appIcon.resize({ width: 16, height: 16 });
    tray = new Tray(trayIcon);
    tray.setToolTip("Nexus Desktop Companion");
    const contextMenu = Menu.buildFromTemplate(contextMenuArray);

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
};
