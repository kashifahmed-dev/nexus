"use client";

import { Suspense, useEffect, useState } from "react";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import NavBar from "@/components/NavBar";
import { useChatStore } from "@/store/chatData.store";

function SidebarGuard({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const { devices, selectedDeviceId, setSelectedDevice } = useDeviceStore();
  const { activeSessionId, fetchChatSessions, sessions } = useChatStore();
  const router = useRouter();

  return (
    <Sidebar
      collapsed={collapsed}
      devices={devices}
      selectedDeviceId={selectedDeviceId}
      onDeviceSelect={(d) => setSelectedDevice(d.id)}
      onDeviceLockToggle={(d) =>
        console.log("Triggering the device lock toggle", d)
      }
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

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isAuthRoute = pathname?.startsWith("/auth");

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
      <Suspense fallback={null}>
        <div className="flex flex-1 min-h-0 w-full flex-col overflow-hidden">
          <NavBar />
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </div>
        </div>
      </Suspense>
    );
  }

  return (
    <Suspense fallback={null}>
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
    </Suspense>
  );
}
