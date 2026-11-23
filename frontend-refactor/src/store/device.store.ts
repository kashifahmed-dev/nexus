import { create } from "zustand";
import { apiRequest } from "@/lib/api";

export type Device = {
  id: string;
  deviceName: string;
  secretHash: string;
  isOnline: boolean;
};

type DeviceState = {
  devices: Device[];
  fetchDevices: () => Promise<Device[]>;
};

export const useDeviceStore = create<DeviceState>((set) => ({
  devices: [],
  fetchDevices: async () => {
    const res = await apiRequest<Device[]>("/devices");
    const devices = res.data || [];
    set({ devices });
    return devices;
  },
}));
