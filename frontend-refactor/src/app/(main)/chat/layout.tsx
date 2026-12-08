"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { wsService } from "@/services/websocket/ws.service";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const { fetchDevices } = useDeviceStore();
  useEffect(() => {
    if (!_hasHydrated) return;

    if (!token) {
      router.push("/auth");
      return;
    }
    fetchDevices().then((devices) => {
      if (devices.length === 0) {
        router.push("/device-setup");
      } else if (devices.some((d) => !d.secretHash)) {
        router.push("/device-setup?step=pin");
      }
    });
    wsService.connect();
  }, [token, _hasHydrated, router, fetchDevices]);
  return (
    <div className="flex-1 min-h-0 w-full flex overflow-hidden">
      {!_hasHydrated || !token ? (
        <div className="flex-1 flex items-center justify-center bg-brand-base">
          <span className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <div className="hidden">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
