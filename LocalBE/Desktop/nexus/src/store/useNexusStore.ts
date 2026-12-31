import { create } from "zustand";
import { NexusSettings, NexusStatusPayload, SudoStatus } from "../Types";

const TOGGLE_SERVICE_COOLDOWN_MS = 2000;
const START_AGENT_TIMEOUT_MS = 5000;

interface NexusState {
  deviceName: string;
  isConnected: boolean;
  isCloudConnected: boolean;
  ipAddress: string;
  isServiceEnabled: boolean;
  disabledTools: string[];
  sudoStatus: SudoStatus;
  isTogglingService: boolean;
  isLockingDevice: boolean;
  isUnlockingDevice: boolean;
  activeUnlockRequestId: string | null;
  isServiceCooldown: boolean;
  isStartingAgent: boolean;
  isPaired: boolean;
  isPendingUnpair: boolean;
  isAdmin: boolean;
  version: string;
  fetchSettings: () => Promise<NexusSettings>;
  setSettings: (updatedSettings: NexusSettings) => Promise<void>;
  applyStatus: (status: NexusStatusPayload) => void;
  fetchCode: () => Promise<void>;
  toggleService: () => Promise<void>;
  lockDevice: () => Promise<void>;
  unlockDevice: (
    pin: string,
  ) => Promise<{ success: boolean; cancelled?: boolean; msg: string }>;
  cancelUnlock: () => void;
  startAgent: () => Promise<void>;
  unpair: () => Promise<{ success: boolean; error?: string }>;
}

export const useNexusStore = create<NexusState>((set, get) => ({
  deviceName: "Desktop Name",
  isConnected: false,
  isCloudConnected: false,
  ipAddress: "127.0.0.1",
  isServiceEnabled: true,
  disabledTools: [],
  sudoStatus: {
    deviceId: "",
    isUnlocked: false,
    remainingSeconds: 0,
    expiresAt: null,
  },
  isTogglingService: false,
  isLockingDevice: false,
  isUnlockingDevice: false,
  activeUnlockRequestId: null,
  isServiceCooldown: false,
  isStartingAgent: false,
  isPaired: false,
  isPendingUnpair: false,
  isAdmin: false,
  version: "v4.3.1",

  fetchSettings: async () =>
    (await window.nexusAPI?.getSettings()) as NexusSettings,

  setSettings: async (updatedSettings: NexusSettings) => {
    await window.nexusAPI?.updateSettings(updatedSettings);
  },

  toggleService: async () => {
    const { isConnected, isTogglingService, isServiceCooldown } = get();
    if (!isConnected || isTogglingService || isServiceCooldown) return;

    const api = window.nexusAPI;
    if (!api?.toggleService) return;

    set({ isTogglingService: true });
    try {
      const data = await api.toggleService();
      const json = JSON.parse(data);
      if (json.success) {
        set({ isServiceEnabled: Boolean(json.isServiceEnabled) });
      }
    } catch (e) {
      console.error("Failed to toggle service:", e);
    } finally {
      set({ isTogglingService: false, isServiceCooldown: true });
      setTimeout(() => {
        set({ isServiceCooldown: false });
      }, TOGGLE_SERVICE_COOLDOWN_MS);
    }
  },

  lockDevice: async () => {
    const { isConnected, isLockingDevice } = get();
    if (!isConnected || isLockingDevice) return;

    const api = window.nexusAPI;
    if (!api?.lockDevice) return;

    set({ isLockingDevice: true });
    try {
      await api.lockDevice();
    } catch (e) {
      console.error("Failed to lock device:", e);
    } finally {
      set({ isLockingDevice: false });
    }
  },

  unlockDevice: async (pin: string) => {
    const { isConnected, isUnlockingDevice } = get();
    if (!isConnected || isUnlockingDevice) {
      return { success: false, msg: "Agent is offline." };
    }

    const api = window.nexusAPI;
    if (!api?.unlockDevice) {
      return { success: false, msg: "Unlock not supported by this build." };
    }

    const requestId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "")
        : `${Date.now()}${Math.random().toString(16).slice(2)}`;

    set({ isUnlockingDevice: true, activeUnlockRequestId: requestId });
    try {
      const raw = await api.unlockDevice(pin, requestId);
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return {
        success: Boolean(parsed?.success),
        cancelled: Boolean(parsed?.cancelled),
        msg:
          parsed?.msg ||
          (parsed?.success ? "Device unlocked." : "Invalid PIN."),
      };
    } catch (e: unknown) {
      return {
        success: false,
        msg: e instanceof Error ? e.message : "Failed to unlock device.",
      };
    } finally {
      if (get().activeUnlockRequestId === requestId) {
        set({ isUnlockingDevice: false, activeUnlockRequestId: null });
      }
    }
  },

  cancelUnlock: () => {
    const reqId = get().activeUnlockRequestId;
    set({ isUnlockingDevice: false, activeUnlockRequestId: null });
    if (reqId) {
      void window.nexusAPI?.cancelRequest?.(reqId);
    }
  },

  startAgent: async () => {
    const { isStartingAgent, isConnected } = get();
    if (isStartingAgent || isConnected) return;

    set({ isStartingAgent: true });
    try {
      await window.nexusAPI?.startAgent?.();
      setTimeout(() => {
        void get().fetchCode();
      }, 1000);
    } catch (e) {
      console.error("Failed to start agent:", e);
      set({ isStartingAgent: false });
      return;
    }

    setTimeout(() => {
      if (get().isStartingAgent) {
        set({ isStartingAgent: false });
      }
    }, START_AGENT_TIMEOUT_MS);
  },

  applyStatus: (json: NexusStatusPayload) => {
    if (json.isConnected === false) {
      set({ isConnected: false, isCloudConnected: false, isAdmin: false });
      return;
    }

    set({
      deviceName: json.deviceName || "Nexus Desktop",
      isPaired: Boolean(json.isPaired),
      isPendingUnpair: Boolean(json.isPendingUnpair),
      isConnected: true,
      isStartingAgent: false,
      isCloudConnected: Boolean(json.isCloudConnected),
      ipAddress: json.ipAddress || "127.0.0.1",
      isServiceEnabled: json.isServiceEnabled ?? true,
      disabledTools: Array.isArray(json.disabledTools)
        ? json.disabledTools
        : get().disabledTools,
      sudoStatus: json.sudoStatus ?? get().sudoStatus,
      isAdmin: Boolean(json.isAdmin),
    });
  },

  fetchCode: async () => {
    try {
      const api = window.nexusAPI;
      if (!api?.getNexusStatus) return;

      const data = await api.getNexusStatus();
      const json: NexusStatusPayload = JSON.parse(data);
      get().applyStatus(json);
    } catch {
      set({ isConnected: false, isCloudConnected: false, isAdmin: false });
    }
  },

  unpair: async () => {
    try {
      const api = window.nexusAPI;
      if (!api?.unpair) {
        return { success: false, error: "IPC bridge unavailable" };
      }
      const raw = await api.unpair();
      const json = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (json?.success === false) {
        return {
          success: false,
          error: json.error || "Failed to unpair device",
        };
      }
      set({
        isPaired: Boolean(json?.isPaired),
        isPendingUnpair: Boolean(json?.isPendingUnpair),
      });
      await get().fetchCode();
      return { success: true };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to unpair device";
      console.warn("Unpair API call failed:", e);
      return { success: false, error: msg };
    }
  },
}));
