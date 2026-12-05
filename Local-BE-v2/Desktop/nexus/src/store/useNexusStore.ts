import { create } from "zustand";

interface NexusState {
  code: string;
  setCode: (val: string) => void;
  deviceName: string;
  isConnected: boolean;
  isCloudConnected: boolean;
  ipAddress: string;
  isServiceEnabled: boolean;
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
  tick: () => void;
  unpair: () => Promise<void>;
}

export const useNexusStore = create<NexusState>((set, get) => ({
  code: "------",
  setCode: (val: string) => {
    set(() => ({ code: val }));
  },
  deviceName: "Desktop Name",
  isConnected: false,
  isCloudConnected: false,
  ipAddress: "127.0.0.1",
  isServiceEnabled: true,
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
    try {
      if ((window as any).nexusAPI?.toggleService) {
        const data = await (window as any).nexusAPI.toggleService();
        const json = JSON.parse(data);
        if (json.success) {
          set({ isServiceEnabled: json.isServiceEnabled });
        }
      }
    } catch (e) {
      console.error("Failed to toggle service:", e);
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
    } catch (error) {
      console.error("Failed to fetch status:", error);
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
      if ((window as any).nexusAPI?.unpair) {
        await (window as any).nexusAPI.unpair();
      }
    } catch (e) {
      console.warn("Unpair API call failed:", e);
    }
    set({ isPaired: false, remainingSeconds: 300 });
    await get().fetchCode();
  },
}));
