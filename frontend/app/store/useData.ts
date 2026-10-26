import { create } from "zustand";

interface DataType {
  localBackendVersion: string;
  isDownloadAlertOpen: boolean;
  openDownloadAlert: () => void;
  closeDownloadAlert: () => void;
  code: string;
  expiresIn: number;
  cooldown: number;
  isLoading: boolean;
  error: string | null;
  setError: (msg: string | null) => void;
  // Actions
  fetchOrGenerateCode: (token: string, forceNew?: boolean) => Promise<void>;
  tick: () => void;
  resetPairing: () => void;
}

const useData = create<DataType>((set, get) => ({
  localBackendVersion: "3.0.0",
  isDownloadAlertOpen: false,
  openDownloadAlert: () => set({ isDownloadAlertOpen: true }),
  closeDownloadAlert: () => set({ isDownloadAlertOpen: false }),

  code: "------",
  expiresIn: 0,
  cooldown: 0,
  isLoading: false,
  error: null,
  setError: (msg: string | null) => set({ error: msg }),

  fetchOrGenerateCode: async (token: string, forceNew = false) => {
    if (get().cooldown > 0 && forceNew) return;
    set({ isLoading: true, error: null });

    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

    try {
      // 1. If not forcing a new code, first check if an active one exists in Redis
      if (!forceNew) {
        const res = await fetch(`${backendUrl}/api/devices/active-code`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.hasCode && data.code && data.expiresIn > 0) {
          set({ code: data.code, expiresIn: data.expiresIn, isLoading: false });
          return;
        }
      }

      // 2. Otherwise generate a fresh code
      const genRes = await fetch(`${backendUrl}/api/devices/generate-code`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const genData = await genRes.json();
      if (genData.success) {
        set({
          code: genData.code,
          expiresIn: genData.expiresIn || 300,
          cooldown: 5,
          isLoading: false,
        });
      } else {
        set({ error: genData.msg, isLoading: false });
      }
    } catch {
      set({ error: "Failed to connect to backend", isLoading: false });
    }
  },

  tick: () => {
    const { expiresIn, cooldown } = get();
    set({
      cooldown: cooldown > 0 ? cooldown - 1 : 0,
      expiresIn: expiresIn > 1 ? expiresIn - 1 : 0,
      code: expiresIn <= 1 ? "------" : get().code,
    });
  },

  resetPairing: () => set({ code: "------", expiresIn: 0, error: null }),
}));
export default useData;
