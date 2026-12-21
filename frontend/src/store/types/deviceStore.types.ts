export type DeviceConnectionStatus = "online" | "offline" | "reconnecting";

export type Device = {
  id: string;
  hasPin: boolean;
  deviceName?: string;
  name?: string;
  ipAddress?: string;
  online: boolean;
  status?: DeviceConnectionStatus;
  isUnlocked?: boolean;
  unlockedUntil?: number | null;
  service?: boolean;
  disabledTools?: string[];
  lastSeen?: string;
};
export type UnlockDataType = {
  deviceId: string;
  isUnlocked: boolean;
  expiresAt: number | null;
  expiresInSeconds?: number;
};
export type BlockedDataType = {
  blocked: boolean;
  showForgotPin: boolean;
  retryAfterSeconds?: number;
  attemptsLeft: number;
};
export type DeviceState = {
  devices: Device[];
  selectedDeviceId: string | null;
  liveStatus: Record<string, boolean>;
  unlockingDevice: Device | null;
  isDeviceLoading: boolean;
  setIsDeviceLoading: (isDeviceLoading: boolean) => void;
  setUnlockingDevice: (device: Device | null) => void;
  unlockDevice: (
    pin: string,
    device: Device,
  ) => Promise<{
    success: boolean;
    msg?: string;
    data?: BlockedDataType | UnlockDataType | null;
  }>;
  lockDevice: (device: Device) => Promise<{
    success: boolean;
    msg?: string;
    data?: UnlockDataType | null;
  }>;
  setSelectedDevice: (id: string | null) => void;
  syncDeviceList: (list: Device[]) => void;
  updateDeviceStatus: (deviceId: string, patch: Partial<Device>) => void;
  expireDeviceUnlock: (deviceId: string) => void;
  fetchDevices: () => Promise<Device[] | null>;
  changeDevicePin: (
    deviceId: string,
    pin: string,
  ) => Promise<{ success: boolean; data?: unknown; msg?: string }>;
  changeDeviceSettings: (
    deviceId: string,
    settings: { deviceName?: string; disabledTools?: string[] },
  ) => Promise<{ success: boolean; data?: unknown; msg?: string }>;
};
