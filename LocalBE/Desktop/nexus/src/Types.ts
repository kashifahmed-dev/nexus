// Shared settings shape between Electron main process (disk/Registry) and React SettingsPanel
export interface NexusSettings {
  autoStart: boolean; // Register HKCU\...\Run\NexusDesktopApp
  startMinimized: boolean; // Pass --hidden when auto-starting at Windows logon
  minimizeToTray: boolean; // Hide window instead of quitting when clicking X
  autoUpdate: boolean;
}

export interface NexusStatusPayload {
  deviceName?: string;
  isConnected?: boolean;
  isCloudConnected?: boolean;
  ipAddress?: string;
  isServiceEnabled?: boolean;
  isPaired?: boolean;
  isPendingUnpair?: boolean;
  isAdmin?: boolean;
}

export interface NexusAPI {
  onLog: (callback: (log: string) => void) => () => void;
  onStatusChange: (callback: (status: NexusStatusPayload) => void) => () => void;
  pairWithCode: (code: string) => Promise<string>;
  getNexusStatus: () => Promise<string>;
  unpair: () => Promise<string>;
  toggleService: () => Promise<string>;
  startAgent: () => Promise<boolean>;
  getSettings: () => Promise<NexusSettings>;
  updateSettings: (partial: Partial<NexusSettings>) => Promise<NexusSettings>;
}

declare global {
  interface Window {
    nexusAPI?: NexusAPI;
  }
}
