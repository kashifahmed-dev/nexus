import { create } from "zustand";
import { apiRequest } from "@/lib/api";

export type Device = {
  id: string;
  deviceName: string;
  secretHash: string;
  isOnline: boolean;
  unlockedUntil?: number | null;
  lastSeen?: string;
};

type DeviceState = {
  devices: Device[];
  selectedDeviceId: string | null;
  liveStatus: Record<string, boolean>;
  setSelectedDevice: (id: string | null) => void;
  syncDeviceList: (list: Array<{ id: string; online: boolean }>) => void;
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
        liveStatus[item.id] = item.online;
      }
      const devices = state.devices.map((d) => ({
        ...d,
        isOnline: liveStatus[d.id] ?? d.isOnline,
      }));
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
