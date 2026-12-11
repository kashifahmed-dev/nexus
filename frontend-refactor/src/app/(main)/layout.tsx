"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;

    if (token) {
      wsService.connect();
      const offList = wsService.on("device_list", (payload) => {
        console.log(payload.devices);
        useDeviceStore.getState().syncDeviceList(payload.devices);
      });
      const offStatus = wsService.on("device_status", (payload) => {
        useDeviceStore
          .getState()
          .updateDeviceStatus(payload.device.id, payload.online);
      });
      return () => {
        offList();
        offStatus();
      };
    } else {
      wsService.disconnect(false);
    }
  }, [token, _hasHydrated]);

  return <>{children}</>;
}
