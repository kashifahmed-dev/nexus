import { create } from "zustand";

import { NexusSettings } from "../Types";

const TOGGLE_SERVICE_COOLDOWN_MS = 2000;

interface NexusState {
  code: string;
  fetchSettings: () => Promise<NexusSettings>;
  setSettings: (updatedsettings: NexusSettings) => Promise<void>;
  setCode: (val: string) => void;
  deviceName: string;
  isConnected: boolean;
  isCloudConnected: boolean;
  ipAddress: string;
  isServiceEnabled: boolean;
  isTogglingService: boolean;
  isServiceCooldown: boolean;
  isPaired: boolean;
  isAdmin: boolean;
  setIsPaired: (val: boolean) => void;
  remainingSeconds: number;
  cooldown: number;
  copied: boolean;
  setIsCopied: (val: boolean) => void;
  fetchCode: () => Promise<void>;
  generateNewCode: () => Promise<void>;
  copyCode: () => void;
  toggleService: () => Promise<void>;
  startAgent: () => Promise<void>;
  tick: () => void;
  unpair: () => Promise<{ success: boolean; error?: string }>;
}

export const useNexusStore = create<NexusState>((set, get) => ({
  code: "------",
  fetchSettings: async () =>
    (await (window as any).nexusAPI.getSettings()) as NexusSettings,
  setSettings: async (updatedSettings: NexusSettings) =>
    await (window as any).nexusAPI.updateSettings(updatedSettings),
  setCode: (val: string) => {
    set(() => ({ code: val }));
  },
  deviceName: "Desktop Name",
  isConnected: false,
  isCloudConnected: false,
  ipAddress: "127.0.0.1",
  isServiceEnabled: true,
  isTogglingService: false,
  isServiceCooldown: false,
  isPaired: false,
  isAdmin: false,
  setIsPaired: (val: boolean) => {
    set({ isPaired: val });
  },
  remainingSeconds: 300,
  cooldown: 0,
  copied: false,
  setIsCopied: (val: boolean) => {
    set(() => ({ copied: val }));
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
  startAgent: async () => {
    try {
      await window.nexusAPI?.startAgent?.();
      setTimeout(() => {
        void get().fetchCode();
      }, 1000);
    } catch (e) {
      console.error("Failed to start agent:", e);
    }
  },
  fetchCode: async () => {
    try {
      const api = (window as any).nexusAPI;
      if (!api?.getNexusStatus) return;

      const data = await api.getNexusStatus();
      const json = JSON.parse(data);

      set({
        deviceName: json.deviceName || "Nexus Desktop",
        isPaired: Boolean(json.isPaired),
        isConnected: true,
        isCloudConnected: Boolean(json.isCloudConnected),
        ipAddress: json.ipAddress || "127.0.0.1",
        isServiceEnabled: json.isServiceEnabled ?? true,
        isAdmin: Boolean(json.isAdmin),
      });
    } catch {
      set({ isConnected: false, isCloudConnected: false, isAdmin: false });
    }
  },

  generateNewCode: async () => {
    // If cooldown is active or cloud is not connected, prevent spam
    if (get().cooldown > 0 || !get().isCloudConnected) return;

    try {
      set({ cooldown: 5 });
      const data = await (window as any).nexusAPI.getNewCode();
      const json = JSON.parse(data);

      if (json.isPaired) {
        set({
          code: "------",
          deviceName: json.deviceName,
          isPaired: json.isPaired,
          isCloudConnected: Boolean(json.isCloudConnected),
        });
        return;
      }

      set({
        code: json.code || "------",
        deviceName: json.deviceName || "Nexus Desktop",
        isPaired: false,
        isCloudConnected: Boolean(json.isCloudConnected),
        ipAddress: json.ipAddress || get().ipAddress,
        remainingSeconds: json.code ? 300 : 0,
      });
    } catch (error) {
      console.error("Failed to generate new code:", error);
    }
  },
  copyCode: async () => {
    const { code } = get();
    if (!code || code === "------") return;
    try {
      await navigator.clipboard.writeText(code);
      set({ copied: true });
      setTimeout(() => {
        set({ copied: false });
      }, 1500);
    } catch (err) {
      console.error("Failed to copy code to clipboard:", err);
    }
  },
  tick: () => {
    const {
      remainingSeconds,
      cooldown,
      generateNewCode,
      isPaired,
      isCloudConnected,
    } = get();
    if (isPaired || !isCloudConnected) return;

    if (cooldown > 0) {
      set({ cooldown: cooldown - 1 });
    }

    if (remainingSeconds > 1) {
      set({ remainingSeconds: remainingSeconds - 1 });
    } else if (remainingSeconds === 1) {
      generateNewCode();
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
      set({ isPaired: false, remainingSeconds: 300 });
      await get().fetchCode();
      return { success: true };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to unpair device";
      console.warn("Unpair API call failed:", e);
      return { success: false, error: msg };
    }
  },
}));
