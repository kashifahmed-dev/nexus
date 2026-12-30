"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import NavBar from "@/components/NavBar";
import { useChatStore } from "@/store/chatData.store";
import DeviceUnlockPopUp from "@/components/auth/Devices/DeviceUnlockPopUp";
import { BlockedDataType } from "@/store/types/deviceStore.types";

function SidebarGuard({
  collapsed,
  onToggleCollapse,
  onAfterNavigate,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onAfterNavigate?: () => void;
}) {
  const {
    devices,
    isDeviceLoading,
    setUnlockingDevice,
    selectedDeviceId,
    setSelectedDevice,
  } = useDeviceStore();
  const { activeSessionId, fetchChatSessions, sessions } = useChatStore();
  const router = useRouter();

  return (
    <Sidebar
      collapsed={collapsed}
      devices={devices}
      isDeviceLoading={isDeviceLoading}
      selectedDeviceId={selectedDeviceId}
      onDeviceSelect={(d) => {
        setSelectedDevice(d.id);
        onAfterNavigate?.();
      }}
      onDeviceLockToggle={(d) => {
        setUnlockingDevice(d);
        onAfterNavigate?.();
      }}
      onDeviceSettings={(d) => {
        router.push("/devices/" + d.id);
        onAfterNavigate?.();
      }}
      onToggleCollapse={onToggleCollapse}
      // Navigation and Chat
      activeChatId={activeSessionId}
      onNewChat={() => {
        router.push("/chat");
        onAfterNavigate?.();
      }}
      onOpenChat={(id) => {
        router.push(`/chat/${id}`);
        onAfterNavigate?.();
      }}
      onNavigate={(page) => {
        if (page === "add-device") router.push("/devices/add");
        if (page === "images") router.push("/images");
        if (page === "mcp") router.push("/mcp");
        if (page === "settings") router.push("/settings");
        onAfterNavigate?.();
      }}
      chats={sessions}
      onReloadChat={fetchChatSessions}
    />
  );
}
function MainSuspenseWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith("/auth");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMobileSidebarOpen(false));
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  //Unlocking Device
  const {
    devices,
    unlockingDevice,
    setUnlockingDevice,
    unlockDevice,
    lockDevice,
    fetchDevices,
    expireDeviceUnlock,
  } = useDeviceStore();
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockSuccess, setUnlockSuccess] = useState<string | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [blockedData, setBlockedData] = useState<BlockedDataType | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetUnlockModal = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setUnlockingDevice(null);
    setUnlockError(null);
    setUnlockSuccess(null);
    setBlockedData(null);
  };

  const scheduleCloseAfterSuccess = (msg: string) => {
    setUnlockSuccess(msg);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      resetUnlockModal();
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];
    const now = Date.now();

    for (const device of devices) {
      if (!device.isUnlocked || typeof device.unlockedUntil !== "number") {
        continue;
      }

      const remainingMs = device.unlockedUntil - now;
      if (remainingMs <= 0) {
        expireDeviceUnlock(device.id);
        continue;
      }

      timers.push(
        setTimeout(() => {
          expireDeviceUnlock(device.id);
        }, remainingMs),
      );
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [devices, expireDeviceUnlock]);

  useEffect(() => {
    if (!token && _hasHydrated && !isAuthRoute) {
      const currentUri = `${pathname}${window.location.search}`;
      router.push(`/auth/login?next=${encodeURIComponent(currentUri)}`);
    }
  }, [router, token, _hasHydrated, isAuthRoute, pathname]);

  useEffect(() => {
    if (!_hasHydrated) return;

    if (token) {
      wsService.connect();
      if (!isAuthRoute) {
        fetchDevices().then((devices) => {
          if (!devices) return;
          if (devices.length === 0) {
            router.push("/auth/device-setup");
          } else if (devices.some((d) => !d.hasPin)) {
            router.push("/auth/device-setup?step=pin");
          }
        });
      }
      const offList = wsService.on("device_list", (payload) => {
        useDeviceStore.getState().syncDeviceList(payload.devices);
      });
      const offStatus = wsService.on("device_status", (payload) => {
        const patch: Record<string, unknown> = {
          ...payload.device,
          online: payload.online,
          status: payload.status ?? (payload.online ? "online" : "offline"),
        };
        if (payload.sudo_state) {
          patch.isUnlocked = payload.sudo_state.isUnlocked;
          patch.unlockedUntil = payload.sudo_state.expiresAt;
        }
        if (Array.isArray(payload.disabledTools)) {
          patch.disabledTools = payload.disabledTools;
        }
        useDeviceStore.getState().updateDeviceStatus(payload.device.id, patch);
      });

      const offUnpaired = wsService.on("device_removed", (payload) => {
        const removedDeviceId = payload.deviceId;
        const { devices, syncDeviceList } = useDeviceStore.getState();
        const updatedDevices = devices.filter((d) => d.id !== removedDeviceId);
        syncDeviceList(updatedDevices);
      });
      return () => {
        offList();
        offStatus();

        offUnpaired();
      };
    } else {
      wsService.disconnect();
    }
  }, [token, _hasHydrated, isAuthRoute, fetchDevices, router]);

  if (isAuthRoute) {
    return (
      <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden">
        <NavBar />
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden">
        {/* Desktop persistent sidebar */}
        <div className="hidden h-full shrink-0 md:flex">
          <SidebarGuard
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          />
        </div>

        {/* Mobile animated overlay sidebar */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 flex md:hidden">
              <motion.button
                type="button"
                aria-label="Close sidebar"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileSidebarOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex h-full max-w-[85vw] shadow-2xl shadow-black/60"
              >
                <SidebarGuard
                  collapsed={false}
                  onToggleCollapse={() => setMobileSidebarOpen(false)}
                  onAfterNavigate={() => setMobileSidebarOpen(false)}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <NavBar
            sidebarCollapsed={sidebarCollapsed}
            leftSidebarOpen={mobileSidebarOpen}
            onToggleLeftSidebar={() => setMobileSidebarOpen((v) => !v)}
          />
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </div>
        </div>
      </div>

      <DeviceUnlockPopUp
        open={Boolean(unlockingDevice)}
        device={unlockingDevice}
        error={unlockError}
        successMsg={unlockSuccess}
        blockedData={blockedData}
        loading={unlockLoading}
        onClose={resetUnlockModal}
        onUnlock={async (pin, device) => {
          setUnlockLoading(true);
          setUnlockError(null);
          setUnlockSuccess(null);
          const res = await unlockDevice(pin, device);
          setUnlockLoading(false);

          if (res.success) {
            setBlockedData(null);
            scheduleCloseAfterSuccess(
              res.msg ?? "Device unlocked successfully!",
            );
          } else {
            setUnlockError(res.msg ?? "Failed to unlock device");
            if (res.data && "blocked" in res.data) {
              setBlockedData(res.data);
            }
          }
        }}
        onLock={async (device) => {
          setUnlockLoading(true);
          setUnlockError(null);
          setUnlockSuccess(null);
          const res = await lockDevice(device);
          setUnlockLoading(false);

          if (res.success) {
            scheduleCloseAfterSuccess(res.msg ?? "Device locked successfully.");
          } else {
            setUnlockError(res.msg ?? "Failed to lock device");
          }
        }}
      />
    </>
  );
}
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <MainSuspenseWrapper>{children}</MainSuspenseWrapper>
    </Suspense>
  );
}
