import { create } from "zustand";
import { apiRequest } from "@/lib/api";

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

type DeviceState = {
  devices: Device[];
  selectedDeviceId: string | null;
  liveStatus: Record<string, boolean>;
  setSelectedDevice: (id: string | null) => void;
  syncDeviceList: (list: Device[]) => void;
  updateDeviceStatus: (deviceId: string, online: boolean) => void;
  fetchDevices: () => Promise<Device[]>;
};

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: [],
  selectedDeviceId: null,
  liveStatus: {},
  syncDeviceList: (list) =>
    set((state) => {
      const liveStatus = { ...state.liveStatus };
      for (const item of list) {
        const status = item.online ?? item.isOnline ?? false;
        liveStatus[item.id] = status;
      }

      const existingMap = new Map(state.devices.map((d) => [d.id, d]));
      const devices: Device[] = list.map((item) => {
        const existing = existingMap.get(item.id);
        const status =
          item.online ?? item.isOnline ?? existing?.isOnline ?? false;

        return {
          ...existing,
          ...item,
          deviceName:
            item.deviceName ??
            item.name ??
            existing?.deviceName ??
            "Nexus Device",
          isOnline: status,
          online: status,
          isUnlocked: item.isUnlocked ?? existing?.isUnlocked ?? false,
          unlockedUntil: item.unlockedUntil ?? existing?.unlockedUntil ?? null,
          service: item.service ?? existing?.service ?? false,
        };
      });

      const onlineDevice = devices.find((d) => d.isOnline);
      return {
        liveStatus,
        devices,
        selectedDeviceId: onlineDevice?.id ?? state.selectedDeviceId,
      };
    }),
  updateDeviceStatus: (deviceId, online) =>
    set((state) => ({
      liveStatus: { ...state.liveStatus, [deviceId]: online },
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, isOnline: online } : d,
      ),
    })),
  setSelectedDevice: (id) => set({ selectedDeviceId: id }),
  fetchDevices: async () => {
    const res = await apiRequest<Device[]>("/devices");
    const devices = res.data || [];
    set({ devices });
    let currentDeviceId = get().selectedDeviceId;
    if (!currentDeviceId) {
      currentDeviceId =
        devices.find((d) => d.isOnline)?.id ?? devices[0]?.id ?? null;
    }
    set({ devices, selectedDeviceId: currentDeviceId });
    return devices;
  },
}));
