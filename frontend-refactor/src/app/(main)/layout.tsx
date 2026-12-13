"use client";

import { Suspense, useEffect, useState } from "react";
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
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const { devices, setUnlockingDevice, selectedDeviceId, setSelectedDevice } =
    useDeviceStore();
  const { activeSessionId, fetchChatSessions, sessions } = useChatStore();
  const router = useRouter();

  return (
    <Sidebar
      collapsed={collapsed}
      devices={devices}
      selectedDeviceId={selectedDeviceId}
      onDeviceSelect={(d) => setSelectedDevice(d.id)}
      onDeviceLockToggle={(d) => setUnlockingDevice(d)}
      onDeviceSettings={() => router.push("/devices")}
      onToggleCollapse={onToggleCollapse}
      // Navigation and Chat
      activeChatId={activeSessionId}
      onNewChat={() => router.push("/chat")}
      onOpenChat={(id) => router.push(`/chat/${id}`)}
      onNavigate={(page) => {
        if (page === "add-device") router.push("/auth/device-setup");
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
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();

  //Unlocking Device
  const { unlockingDevice, setUnlockingDevice, unlockDevice } =
    useDeviceStore();
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [blockedData, setBlockedData] = useState<BlockedDataType | null>(null);

  useEffect(() => {
    if (!token && _hasHydrated) router.push("/auth/login");
  }, [router, token, _hasHydrated]);

  useEffect(() => {
    if (!_hasHydrated) return;

    if (token) {
      wsService.connect();
      const offList = wsService.on("device_list", (payload) => {
        useDeviceStore.getState().syncDeviceList(payload.devices);
      });
      const offStatus = wsService.on("device_status", (payload) => {
        useDeviceStore
          .getState()
          .updateDeviceStatus(
            payload.device.id,
            payload.online,
            Boolean(payload.device.service),
          );
      });
      return () => {
        offList();
        offStatus();
      };
    } else {
      wsService.disconnect(false);
    }
  }, [token, _hasHydrated]);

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
      <div className="flex flex-1 min-h-0 w-full overflow-hidden">
        <SidebarGuard
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <NavBar
            sidebarCollapsed={sidebarCollapsed}
            onToggleLeftSidebar={() => setSidebarCollapsed((v) => !v)}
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
        blockedData={blockedData}
        loading={unlockLoading}
        onClose={() => {
          setUnlockingDevice(null);
          setUnlockError(null);
          setBlockedData(null);
        }}
        onUnlock={async (pin, device) => {
          setUnlockLoading(true);
          setUnlockError(null);
          const res = await unlockDevice(pin, device);
          setUnlockLoading(false);

          if (res.success) {
            setUnlockingDevice(null);
            setBlockedData(null);
          } else {
            setUnlockError(res.msg ?? "Failed to unlock device");
            if (res.data && "blocked" in res.data) {
              setBlockedData(res.data);
            }
          }
        }}
        onForgotPin={(device) => {
          setUnlockingDevice(null);
          router.push("/devices"); // or your reset PIN route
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
