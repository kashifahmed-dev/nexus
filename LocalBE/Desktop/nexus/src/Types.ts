export type NotificationToolKey =
  | "terminal"
  | "capture_screen"
  | "launch_app"
  | "errors"
  | "general";

// Shared settings shape between Electron main process (disk/Registry) and React SettingsPanel
export interface NexusSettings {
  autoStart: boolean; // Register HKCU\...\Run\NexusDesktopApp
  startMinimized: boolean; // Pass --hidden when auto-starting at Windows logon
  minimizeToTray: boolean; // Hide window instead of quitting when clicking X
  checkUpdates: boolean;
  notificationsEnabled?: boolean;
  mutedUntil?: number | null; // Epoch ms; notifications suppressed while Date.now() < mutedUntil
  notificationTools?: Partial<Record<NotificationToolKey, boolean>>;
}

export interface SudoStatus {
  deviceId: string;
  isUnlocked: boolean;
  remainingSeconds: number;
  expiresAt: number | null;
}

export interface UpdateStatus {
  state: "idle" | "checking" | "up-to-date" | "available" | "error";
  kind?: "app" | "service";
  version?: string;
  url?: string;
  notes?: string;
  error?: string;
}

export interface NexusStatusPayload {
  deviceName?: string;
  isConnected?: boolean;
  isCloudConnected?: boolean;
  ipAddress?: string;
  isServiceEnabled?: boolean;
  disabledTools?: string[];
  sudoStatus?: SudoStatus;
  isPaired?: boolean;
  isPendingUnpair?: boolean;
  isAdmin?: boolean;
  serviceVersion?: string;
}

export interface NexusAPI {
  onLog: (callback: (log: string) => void) => () => void;
  onStatusChange: (
    callback: (status: NexusStatusPayload) => void,
  ) => () => void;
  pairWithCode: (code: string) => Promise<string>;
  getNexusStatus: () => Promise<string>;
  unpair: () => Promise<string>;
  toggleService: () => Promise<string>;
  lockDevice: () => Promise<string>;
  unlockDevice: (pin: string, requestId?: string) => Promise<string>;
  cancelRequest: (requestId: string) => Promise<string>;
  startAgent: () => Promise<boolean>;
  getSettings: () => Promise<NexusSettings>;
  updateSettings: (partial: Partial<NexusSettings>) => Promise<NexusSettings>;
  checkForUpdates: () => Promise<UpdateStatus>;
  openUpdateDownload: () => Promise<void>;
  getUpdateStatus: () => Promise<UpdateStatus>;
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => () => void;
}

declare global {
  interface Window {
    nexusAPI?: NexusAPI;
  }
}
