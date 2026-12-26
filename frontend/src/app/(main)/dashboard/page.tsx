"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import DashboardHero from "@/components/dashboard/DashboardHero";
import DashboardStats from "@/components/dashboard/DashboardStats";
import DashboardAnalytics from "@/components/dashboard/DashboardAnalytics";
import DashboardDevicesSection from "@/components/dashboard/DashboardDevicesSection";
import DashboardSessionsSection from "@/components/dashboard/DashboardSessionsSection";
import DashboardShortcuts from "@/components/dashboard/DashboardShortcuts";
import FadeIn from "@/components/ui/FadeIn";
import type {
  DashboardAnalyticsData,
  DashboardSession,
} from "@/components/dashboard/types";

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const devices = useDeviceStore((state) => state.devices);
  const isDeviceLoading = useDeviceStore((state) => state.isDeviceLoading);
  const fetchDevices = useDeviceStore((state) => state.fetchDevices);
  const setActiveSession = useChatStore((state) => state.setActiveSession);
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<DashboardAnalyticsData | null>(
    null,
  );
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    const result = await apiRequest<DashboardSession[]>("/chat/sessions", {
      method: "GET",
    });

    if (!result.success || !result.data) {
      setSessionsError(result.msg || "Could not load your recent sessions.");
      setSessions([]);
    } else {
      setSessions(result.data);
    }
    setSessionsLoading(false);
  }, []);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    const result = await apiRequest<DashboardAnalyticsData>("/chat/analytics", {
      method: "GET",
    });

    if (!result.success || !result.data) {
      setAnalyticsError(result.msg || "Could not load analytics.");
    } else {
      setAnalytics(result.data);
    }
    setAnalyticsLoading(false);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    apiRequest<DashboardSession[]>("/chat/sessions", { method: "GET" }).then(
      (result) => {
        if (!isCurrent) return;
        if (!result.success || !result.data) {
          setSessionsError(
            result.msg || "Could not load your recent sessions.",
          );
          setSessions([]);
        } else {
          setSessions(result.data);
        }
        setSessionsLoading(false);
      },
    );

    apiRequest<DashboardAnalyticsData>("/chat/analytics", {
      method: "GET",
    }).then((result) => {
      if (!isCurrent) return;
      if (!result.success || !result.data) {
        setAnalyticsError(result.msg || "Could not load analytics.");
      } else {
        setAnalytics(result.data);
      }
      setAnalyticsLoading(false);
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchDevices(), loadSessions(), loadAnalytics()]);
    setRefreshing(false);
  };

  const openSession = (sessionId: string) => {
    setActiveSession(sessionId);
    router.push(`/chat/${sessionId}`);
  };

  const onlineDevices = devices.filter((device) => device.online).length;
  const readyDevices = devices.filter(
    (device) => device.online && device.service && device.isUnlocked,
  ).length;
  const greetingName = user?.name?.trim().split(/\s+/)[0] || "Operator";

  return (
    <main className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <FadeIn y={10}>
          <DashboardHero
            greetingName={greetingName}
            onPairDevice={() => router.push("/devices/add")}
          />
        </FadeIn>

        <FadeIn delay={0.05} y={10}>
          <DashboardStats
            totalDevices={devices.length}
            onlineDevices={onlineDevices}
            readyDevices={readyDevices}
            sessionsCount={sessions.length}
            sessionsLoading={sessionsLoading}
          />
        </FadeIn>

        <FadeIn delay={0.08} y={10}>
          <DashboardAnalytics
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRetry={() => void loadAnalytics()}
          />
        </FadeIn>

        <FadeIn delay={0.1} y={12}>
          <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[1.15fr_0.85fr]">
            <DashboardDevicesSection
              devices={devices}
              isDeviceLoading={isDeviceLoading}
              refreshing={refreshing}
              onRefresh={handleRefresh}
              onPairDevice={() => router.push("/devices/add")}
            />

            <DashboardSessionsSection
              sessions={sessions}
              sessionsLoading={sessionsLoading}
              sessionsError={sessionsError}
              onRetry={() => void loadSessions()}
              onOpenSession={openSession}
            />
          </div>
        </FadeIn>

        <FadeIn delay={0.14} y={12}>
          <DashboardShortcuts onlineDevices={onlineDevices} />
        </FadeIn>
      </div>
    </main>
  );
}
