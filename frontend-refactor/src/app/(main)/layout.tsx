"use client";

import { Suspense, useEffect } from "react";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { useChatStore } from "@/store/chatData.store";

function SidebarGuard() {
  const { devices, selectedDeviceId, setSelectedDevice } = useDeviceStore();
  const { activeSessionId, fetchChatSessions, sessions } = useChatStore();
  const router = useRouter();
  const pathname = usePathname();
  if (pathname?.startsWith("/auth")) return null;
  return (
    <Sidebar
      devices={devices}
      selectedDeviceId={selectedDeviceId}
      onDeviceSelect={(d) => setSelectedDevice(d.id)}
      onDeviceLockToggle={(d) =>
        console.log("Triggering the device lock toggle", d)
      }
      onDeviceSettings={() => router.push("/devices")}
      // Navigation and Chat
      activeChatId={activeSessionId}
      onNewChat={() => router.push("/chat")}
      onOpenChat={(id) => router.push(`\/chat/${id}`)}
      onNavigate={(page) => {
        if (page === "add-device") router.push("/device-setup");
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

  return (
    <Suspense fallback={null}>
      <div className="flex flex-1 min-h-0 w-full overflow-hidden">
        <SidebarGuard />
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </Suspense>
  );
}
