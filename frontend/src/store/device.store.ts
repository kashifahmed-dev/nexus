import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import {
  BlockedDataType,
  Device,
  DeviceState,
  UnlockDataType,
} from "./types/deviceStore.types";

let inFlightFetchDevices: Promise<Device[] | null> | null = null;

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: [],
  selectedDeviceId: null,
  liveStatus: {},
  unlockingDevice: null,
  isDeviceLoading: false,
  setIsDeviceLoading: (isDeviceLoading) => set({ isDeviceLoading }),

  setUnlockingDevice: (device) => set({ unlockingDevice: device }),
  syncDeviceList: (list) =>
    set((state) => {
      const liveStatus = { ...state.liveStatus };

      const existingMap = new Map(state.devices.map((d) => [d.id, d]));

      const devices: Device[] = list.map((item) => {
        const existing = existingMap.get(item.id);

        const online = item.online ?? existing?.online ?? false;
        const connectionStatus = item.status ?? (online ? "online" : "offline");

        liveStatus[item.id] = online;

        return {
          ...existing,
          ...item,

          deviceName:
            item.deviceName ??
            item.name ??
            existing?.deviceName ??
            "Nexus Device",

          online,
          status: connectionStatus,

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

  updateDeviceStatus: (deviceId, patch) =>
    set((state) => {
      const cleanPatch = Object.fromEntries(
        Object.entries(patch).filter(([, value]) => value !== undefined),
      ) as Partial<Device>;

      if (
        cleanPatch.status === undefined &&
        typeof cleanPatch.online === "boolean"
      ) {
        cleanPatch.status = cleanPatch.online ? "online" : "offline";
      }

      return {
        liveStatus:
          typeof cleanPatch.online === "boolean"
            ? { ...state.liveStatus, [deviceId]: cleanPatch.online }
            : state.liveStatus,

        devices: state.devices.map((d) =>
          d.id === deviceId ? { ...d, ...cleanPatch } : d,
        ),
      };
    }),

  expireDeviceUnlock: (deviceId) =>
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === deviceId
          ? { ...d, isUnlocked: false, unlockedUntil: null }
          : d,
      ),
    })),

  setSelectedDevice: (id) => set({ selectedDeviceId: id }),

  fetchDevices: async () => {
    if (inFlightFetchDevices) return inFlightFetchDevices;

    inFlightFetchDevices = (async () => {
      try {
        set({ isDeviceLoading: true });
        const res = await apiRequest<Device[]>("/devices");
        const fetchedDevices = res.data || [];

        set((state) => {
          const existingMap = new Map(state.devices.map((d) => [d.id, d]));

          const devices = fetchedDevices.map((item) => {
            const existing = existingMap.get(item.id);
            return {
              ...existing,
              ...item,
              status: item.status ?? (item.online ? "online" : "offline"),
              deviceName:
                item.deviceName ??
                item.name ??
                existing?.deviceName ??
                "Nexus Device",
            };
          });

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
              ...Object.fromEntries(
                devices.map((d) => [d.id, d.online ?? false]),
              ),
            },
          };
        });

        return get().devices;
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        console.error("Unable to fetch the Devices: \n", message);
        return null;
      } finally {
        set({ isDeviceLoading: false });
        inFlightFetchDevices = null;
      }
    })();

    return inFlightFetchDevices;
  },
  unlockDevice: async (pin: string, device: Device) => {
    if (!pin || !device)
      return {
        success: false,
        data: null,
        msg: "PIN and device are required",
      };
    if (!device.online) {
      return {
        success: false,
        data: null,
        msg: "Device is currently offline",
      };
    }
    const res = await apiRequest<BlockedDataType | UnlockDataType | null>(
      "/devices/unlock-device",
      {
        method: "POST",
        body: {
          device,
          secretpin: pin,
        },
      },
    );
    if (res.success && res.data && "isUnlocked" in res.data) {
      const unlockedUntil = res.data.expiresAt;
      const devicesList = get().devices;
      const updatedDevices = devicesList.map((d) => {
        return d.id === device.id
          ? { ...d, isUnlocked: true, unlockedUntil }
          : d;
      });
      set({ devices: updatedDevices });
    }
    return {
      success: res.success,
      msg: res.msg,
      data: res.data ?? null,
    };
  },
  lockDevice: async (device: Device) => {
    if (!device) {
      return {
        success: false,
        data: null,
        msg: "Device is required",
      };
    }

    const res = await apiRequest<UnlockDataType | null>(
      "/devices/lock-device",
      {
        method: "POST",
        body: { device },
      },
    );

    if (res.success) {
      const updatedDevices = get().devices.map((d) =>
        d.id === device.id
          ? { ...d, isUnlocked: false, unlockedUntil: null }
          : d,
      );
      set({ devices: updatedDevices });
    }

    return {
      success: res.success,
      msg: res.msg,
      data: res.data ?? null,
    };
  },
  changeDevicePin: async (deviceId, pin) => {
    const res = await apiRequest("/devices/pin", {
      method: "POST",
      body: {
        deviceId,
        pin,
      },
    });
    return res;
  },
  changeDeviceSettings: async (deviceId, settings) => {
    const res = await apiRequest<{
      deviceId: string;
      deviceName?: string;
      disabledTools?: string[];
    }>("/devices/settings", {
      method: "POST",
      body: {
        deviceId,
        ...settings,
      },
    });

    if (res.success && res.data) {
      const updatedName = res.data.deviceName;
      const updatedDisabledTools = res.data.disabledTools;
      set((state) => ({
        devices: state.devices.map((d) =>
          d.id === deviceId
            ? {
                ...d,
                ...(updatedName
                  ? { deviceName: updatedName, name: updatedName }
                  : {}),
                ...(updatedDisabledTools !== undefined
                  ? { disabledTools: updatedDisabledTools }
                  : {}),
              }
            : d,
        ),
      }));
    }

    return res;
  },
}));
