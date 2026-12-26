"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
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
import type {
  DashboardAnalyticsData,
  DashboardSession,
} from "@/components/dashboard/types";

const EASE = [0.22, 1, 0.36, 1] as const;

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
    <main className="flex-1 min-h-0 overflow-y-auto bg-brand-base">
      <div className="mx-auto w-full max-w-[1360px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <DashboardHero
            greetingName={greetingName}
            totalDevices={devices.length}
            onlineDevices={onlineDevices}
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            onPairDevice={() => router.push("/devices/add")}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
        >
          <DashboardStats
            totalDevices={devices.length}
            readyDevices={readyDevices}
            sessionsCount={sessions.length}
            sessionsLoading={sessionsLoading}
            analytics={analytics}
            analyticsLoading={analyticsLoading}
          />
        </motion.div>

        {/* Asymmetric command deck: main canvas + right rail */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE }}
            className="min-w-0"
          >
            <DashboardDevicesSection
              devices={devices}
              isDeviceLoading={isDeviceLoading}
              onPairDevice={() => router.push("/devices/add")}
            />

            <DashboardAnalytics
              analytics={analytics}
              loading={analyticsLoading}
              error={analyticsError}
              onRetry={() => void loadAnalytics()}
            />
          </motion.div>

          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18, ease: EASE }}
            className="min-w-0 lg:border-l lg:border-brand-glow/[0.08] lg:pl-8 xl:pl-10"
          >
            <DashboardSessionsSection
              sessions={sessions}
              sessionsLoading={sessionsLoading}
              sessionsError={sessionsError}
              onRetry={() => void loadSessions()}
              onOpenSession={openSession}
            />

            <DashboardShortcuts onlineDevices={onlineDevices} />
          </motion.aside>
        </div>
      </div>
    </main>
  );
}
