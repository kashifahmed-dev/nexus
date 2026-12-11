import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import { Device, DeviceState } from "./types/deviceStore.types";

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: [],
  selectedDeviceId: null,
  liveStatus: {},

  syncDeviceList: (list) =>
    set((state) => {
      const liveStatus = { ...state.liveStatus };

      const existingMap = new Map(state.devices.map((d) => [d.id, d]));

      const devices: Device[] = list.map((item) => {
        const existing = existingMap.get(item.id);

        const status = item.online ?? existing?.online ?? false;

        liveStatus[item.id] = status;

        return {
          ...existing,
          ...item,

          deviceName:
            item.deviceName ??
            item.name ??
            existing?.deviceName ??
            "Nexus Device",

          online: status,

          isUnlocked: item.isUnlocked ?? existing?.isUnlocked ?? false,

          unlockedUntil: item.unlockedUntil ?? existing?.unlockedUntil ?? null,

          service: item.service ?? existing?.service ?? false,
        };
      });

      const onlineDevice = devices.find((d) => d.online);

      return {
        liveStatus,
        devices,
        selectedDeviceId: onlineDevice?.id ?? state.selectedDeviceId,
      };
    }),

  updateDeviceStatus: (deviceId, online, service) =>
    set((state) => ({
      liveStatus: {
        ...state.liveStatus,
        [deviceId]: online,
      },

      devices: state.devices.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              online,
              service: service ?? d.service,
            }
          : d,
      ),
    })),

  setSelectedDevice: (id) => set({ selectedDeviceId: id }),

  fetchDevices: async () => {
    const res = await apiRequest<Device[]>("/devices");
    const fetchedDevices = res.data || [];

    set((state) => {
      const existingMap = new Map(state.devices.map((d) => [d.id, d]));

      const devices = fetchedDevices.map((item) => ({
        ...existingMap.get(item.id),
        ...item,
      }));

      const currentDeviceId =
        state.selectedDeviceId &&
        devices.some((d) => d.id === state.selectedDeviceId)
          ? state.selectedDeviceId
          : (devices.find((d) => d.online)?.id ?? devices[0]?.id ?? null);

      return {
        devices,
        selectedDeviceId: currentDeviceId,
        liveStatus: {
          ...state.liveStatus,
          ...Object.fromEntries(devices.map((d) => [d.id, d.online ?? false])),
        },
      };
    });

    return get().devices;
  },
}));
