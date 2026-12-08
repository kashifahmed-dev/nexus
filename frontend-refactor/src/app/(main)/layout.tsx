"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";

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
    } else {
      wsService.disconnect(false);
    }
  }, [token, _hasHydrated]);

  return <>{children}</>;
}
