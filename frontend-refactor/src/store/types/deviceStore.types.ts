export type Device = {
  id: string;
  hasPin: boolean;
  deviceName?: string;
  name?: string;
  ipAddress?: string;
  isOnline?: boolean;
  online?: boolean;
  isConnected?: boolean;
  isUnlocked?: boolean;
  unlockedUntil?: number | null;
  service?: boolean;
  lastSeen?: string;
};

export type DeviceState = {
  devices: Device[];
  selectedDeviceId: string | null;
  liveStatus: Record<string, boolean>;
  setSelectedDevice: (id: string | null) => void;
  syncDeviceList: (list: Device[]) => void;
  updateDeviceStatus: (deviceId: string, online: boolean) => void;
  fetchDevices: () => Promise<Device[]>;
};
