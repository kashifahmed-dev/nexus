"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  ChevronUp,
  FolderSearch,
  LoaderCircle,
  Monitor,
  Sparkles,
} from "lucide-react";
import UserMsg from "@/components/chat/UserMsg";
import AIMsgBox from "@/components/chat/AIMsgBox/AIMsgBox";
import InputSendBox, {
  type TokenUsageSummary,
} from "@/components/chat/UI/InputSendBox";
import ChatLimitBanner, {
  CHAT_MESSAGE_LIMIT,
  CHAT_WARNING_THRESHOLD,
} from "@/components/chat/UI/ChatLimitBanner";
import DeviceSelectorBar from "@/components/chat/UI/DeviceSelectorBar";
import LivePhaseStatus, {
  type LivePhase,
} from "@/components/chat/UI/LivePhaseStatus";
import { apiRequest } from "@/lib/api";
import { wsService } from "@/services/websocket/ws.service";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import type { ChatMessage } from "@/store/types/chatStore.types";

const previewMessages: ChatMessage[] = [
  {
    id: "preview-user-message",
    role: "user",
    content: "Open Notepad on my Windows PC.",
    status: "success",
    sessionId: "preview-session",
  },
  {
    id: "preview-assistant-message",
    role: "assistant",
    content: "Notepad is open on your paired Windows PC.",
    stage: "completed",
    workSeconds: 1,
    sessionId: "preview-session",
    executions: [
      {
        stepId: "preview-launch-app",
        toolName: "launch_app",
        label: "Launched Notepad",
        status: "success",
        durationMs: 320,
        display: {
          kind: "tool",
          toolName: "launch_app",
          summary: "Notepad launched successfully",
          details: { appName: "Notepad" },
        },
      },
    ],
  },
];

export default function ChatView({
  sessionId = null,
  preview = false,
}: {
  sessionId?: string | null;
  preview?: boolean;
}) {
  const router = useRouter();
  const {
    messagesBySession,
    activeSessionId,
    workingBySession,
    hasMoreBySession,
    loadingMoreBySession,
    messagesSinceCompactBySession,
    loadMoreMessages,
    markSessionCompacted,
    setWorking,
    setActiveSession,
  } = useChatStore();
  const isWorking = Boolean(workingBySession[sessionId ?? "__new__"]);
  const hasMore = Boolean(activeSessionId && hasMoreBySession[activeSessionId]);
  const loadingMore = Boolean(
    activeSessionId && loadingMoreBySession[activeSessionId],
  );
  //Device Store States
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const devices = useDeviceStore((s) => s.devices);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);
  const activeDeviceId = selectedDeviceId ?? devices[0]?.id;
  const activeDevice = devices.find((d) => d.id === activeDeviceId) ?? null;
  const isDeviceLocked = Boolean(
    activeDevice?.hasPin && !activeDevice.isUnlocked,
  );
  const isDeviceReady = Boolean(
    activeDevice?.online && activeDevice.service && !isDeviceLocked,
  );
  const pendingMessage = useChatStore((state) => state.pendingMessage);
  const setPendingMessage = useChatStore((state) => state.setPendingMessage);
  // Scroll references for auto scroll & pagination position preservation
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const skipNextAutoScrollRef = useRef(false);

  const { token, _hasHydrated } = useAuthStore();
  // Use States
  const messages = useMemo(() => {
    if (preview) return previewMessages;
    return activeSessionId ? (messagesBySession[activeSessionId] ?? []) : [];
  }, [activeSessionId, messagesBySession, preview]); // Prevent Reassignment on each Render ---> useMemo (memory)
  const [input, setInput] = useState("");
  const [tokenUsage, setTokenUsage] = useState<TokenUsageSummary | null>(null);
  const [compacting, setCompacting] = useState(false);
  const [compactError, setCompactError] = useState<string | null>(null);
  const [compactNotice, setCompactNotice] = useState<string | null>(null);
  const prevWorkingRef = useRef(isWorking);

  const countSinceCompact = activeSessionId
    ? (messagesSinceCompactBySession[activeSessionId] ?? messages.length)
    : messages.length;
  const isAtLimit = !preview && countSinceCompact >= CHAT_MESSAGE_LIMIT;
  const showLimitBanner =
    !preview && countSinceCompact >= CHAT_WARNING_THRESHOLD;

  const lastMessage = messages[messages.length - 1];
  const hasActiveAssistantBubble =
    lastMessage?.role === "assistant" && lastMessage.stage === "executing";
  const hasRunningTool =
    hasActiveAssistantBubble &&
    Boolean(lastMessage.executions?.some((step) => step.status === "running"));

  const livePhase: LivePhase = preview
    ? null
    : pendingMessage?.sessionId === activeSessionId &&
        pendingMessage?.status === "sending"
      ? "sending"
      : isWorking && activeSessionId === sessionId && !hasRunningTool
        ? "thinking"
        : null;

  const handleCompact = async () => {
    if (!activeSessionId || compacting) return;
    setCompacting(true);
    setCompactError(null);
    setCompactNotice(null);
    try {
      const res = await apiRequest<{
        summary?: string;
        compactedAt?: string | null;
      }>(`/chat/${activeSessionId}/compact`, { method: "POST" });
      if (!res.success) {
        setCompactError(
          res.msg || "Could not compact this chat. Please try again.",
        );
        return;
      }
      markSessionCompacted(
        activeSessionId,
        res.data?.compactedAt ?? new Date().toISOString(),
      );
      setCompactNotice("Chat compacted — counter reset to 0/15.");
      window.setTimeout(() => setCompactNotice(null), 4000);
    } catch {
      setCompactError("Failed to reach server while compacting.");
    } finally {
      setCompacting(false);
    }
  };

  const refreshTokenUsage = useCallback(async () => {
    if (preview || !token || !_hasHydrated) return;
    const res = await apiRequest<TokenUsageSummary>("/chat/usage", {
      method: "GET",
    });
    if (res.success && res.data) {
      setTokenUsage(res.data);
    }
  }, [preview, token, _hasHydrated]);

  useEffect(() => {
    if (preview || !token || !_hasHydrated) return;
    const timer = window.setTimeout(() => {
      void refreshTokenUsage();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [preview, token, _hasHydrated, refreshTokenUsage]);

  useEffect(() => {
    const wasWorking = prevWorkingRef.current;
    prevWorkingRef.current = isWorking;
    if (wasWorking && !isWorking) {
      const raf = requestAnimationFrame(() => {
        void refreshTokenUsage();
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isWorking, refreshTokenUsage]);

  const handleLoadEarlier = async () => {
    if (!activeSessionId || loadingMore || !hasMore) return;
    const container = scrollContainerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;
    const prevScrollTop = container?.scrollTop ?? 0;

    skipNextAutoScrollRef.current = true;
    const added = await loadMoreMessages(activeSessionId);

    if (added > 0 && container) {
      requestAnimationFrame(() => {
        const nextScrollHeight = container.scrollHeight;
        container.scrollTop =
          prevScrollTop + (nextScrollHeight - prevScrollHeight);
      });
    } else {
      skipNextAutoScrollRef.current = false;
    }
  };

  useEffect(() => {
    if (preview) return;
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, preview]);
  useEffect(() => {
    if (preview) return;
    setActiveSession(sessionId);
  }, [preview, sessionId, setActiveSession]);

  const handleStop = () => {
    if (!activeSessionId) return;
    wsService.send({ type: "stop_ai", sessionId: activeSessionId });
  };
  const handleSend = () => {
    const content = input.trim();
    const device = devices.find((d) => d.id === activeDeviceId);
    if (!content || isWorking || isAtLimit) return;
    const locked = Boolean(device?.hasPin && !device.isUnlocked);
    if (!device || !device.online || !device.service || locked) {
      if (device?.online && device.service && locked) {
        setUnlockingDevice(device);
      }
      setPendingMessage({
        id: `u-${Date.now()}`,
        role: "user",
        content,
        sessionId: activeSessionId,
        status: "error",
        error: !device
          ? "No device paired. Pair a device first."
          : !device.online
            ? "Device is offline"
            : !device.service
              ? "Service is disabled on this device"
              : "Device is locked — enter your PIN to continue",
      });
      return;
    }

    setPendingMessage({
      id: `u-${Date.now()}`,
      role: "user",
      content,
      sessionId: activeSessionId,
      status: "sending",
    });

    setInput("");
    setWorking(activeSessionId, true);

    wsService.send({
      type: "chat_send",
      content,
      deviceId: activeDeviceId,
      sessionId: activeSessionId ?? undefined,
    });
  };

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6"
      >
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {!preview && hasMore && (
            <div className="flex justify-center pb-1">
              <button
                type="button"
                onClick={() => void handleLoadEarlier()}
                disabled={loadingMore}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-border/60 bg-brand-surface/80 px-3.5 py-1.5 text-[11px] font-medium text-brand-glow/75 transition hover:border-brand/50 hover:bg-brand-card hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 cursor-pointer"
              >
                {loadingMore ? (
                  <>
                    <LoaderCircle size={13} className="animate-spin" />
                    <span>Loading earlier messages...</span>
                  </>
                ) : (
                  <>
                    <ChevronUp size={13} />
                    <span>Load earlier messages</span>
                  </>
                )}
              </button>
            </div>
          )}
          {!preview &&
            messages.length === 0 &&
            !isWorking &&
            !(
              pendingMessage && pendingMessage.sessionId === activeSessionId
            ) && (
              <section
                aria-label="Start a new Nexus chat"
                className="flex w-full flex-col items-center justify-center px-1 pt-[55px] pb-[35px] text-center md:min-h-[min(590px,calc(100vh-250px))] md:px-4 md:pt-[42px] md:pb-[54px] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
              >
                <div className="mb-6 grid h-[54px] w-[54px] place-items-center rounded-[18px] border border-brand-border bg-linear-to-br from-brand-card to-brand-surface text-brand shadow-[0_12px_40px_rgba(0,0,0,0.22)]">
                  <Sparkles className="h-5 w-5" strokeWidth={1.7} />
                </div>
                <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-brand-glow">
                  YOUR PERSONAL PC ASSISTANT
                </p>
                <h1 className="m-0 text-[clamp(27px,3.2vw,38px)] leading-[1.12] font-semibold tracking-[-0.055em] text-brand-glow">
                  What should we get done?
                </h1>
                <p className="mt-[13px] mb-[23px] max-w-[430px] text-[13px] leading-[1.7] text-brand-glow/60 md:mb-[30px]">
                  Tell Nexus what you need. It can help you work with your
                  connected Windows PC.
                </p>
                <div className="grid w-full max-w-[650px] grid-cols-1 gap-2.5 text-left md:grid-cols-3">
                  {[
                    {
                      prompt: "Open an app on my PC",
                      title: "Open an app",
                      subtitle: "Launch something on my PC",
                      Icon: Monitor,
                    },
                    {
                      prompt: "Find a file on my PC",
                      title: "Find a file",
                      subtitle: "Search across my files",
                      Icon: FolderSearch,
                    },
                    {
                      prompt: "Check my PC system status",
                      title: "Check system status",
                      subtitle: "Get a quick system overview",
                      Icon: Activity,
                    },
                  ].map(({ prompt, title, subtitle, Icon }) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setInput(prompt)}
                      className="group flex min-h-[68px] min-w-0 cursor-pointer items-center gap-[11px] rounded-[13px] border border-brand-border bg-white/[0.018] p-[13px] text-left text-brand-glow transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.055] md:min-h-[82px] motion-reduce:transition-none"
                    >
                      <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] border border-brand-border bg-brand-card text-brand-glow">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                        <strong className="truncate text-[11px] font-semibold text-brand-glow">
                          {title}
                        </strong>
                        <small className="truncate text-[10px] text-brand-glow/60">
                          {subtitle}
                        </small>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-glow/45 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-glow motion-reduce:transition-none" />
                    </button>
                  ))}
                </div>
                <div className="mt-[25px] flex items-center gap-2 text-[10px] text-brand-glow/50">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isDeviceReady
                        ? "bg-status-online shadow-[0_0_10px_color-mix(in_srgb,var(--color-status-online)_35%,transparent)]"
                        : isDeviceLocked
                          ? "bg-status-offline"
                          : "bg-status-sudo"
                    }`}
                  />
                  {!activeDevice
                    ? "Pair a Windows device to start"
                    : !activeDevice.online
                      ? `${activeDevice.deviceName || "Your device"} is offline`
                      : !activeDevice.service
                        ? `Companion service is paused on ${activeDevice.deviceName || "your device"}`
                        : isDeviceLocked
                          ? `${activeDevice.deviceName || "Your device"} is locked — click to unlock`
                          : `${activeDevice.deviceName || "Your connected device"} is ready when you are`}
                  {activeDevice?.online && isDeviceLocked && (
                    <button
                      type="button"
                      onClick={() => setUnlockingDevice(activeDevice)}
                      className="ml-1 rounded-md border border-status-offline/35 bg-status-offline/10 px-2 py-0.5 text-[10px] font-medium text-status-offline transition hover:bg-status-offline/20 cursor-pointer"
                    >
                      Unlock
                    </button>
                  )}
                </div>
              </section>
            )}
          {messages.map((msg) =>
            msg.role === "user" ? (
              <UserMsg status={msg.status} key={msg.id} content={msg.content} />
            ) : (
              <AIMsgBox
                key={msg.id}
                textMsg={msg.content}
                steps={msg.executions}
                workSeconds={msg.workSeconds}
                isWorking={msg.stage === "executing"}
                isAborted={msg.stage === "aborted"}
                animateTyping={Boolean(msg.isLiveFinal)}
              />
            ),
          )}
          {!preview &&
            pendingMessage &&
            pendingMessage.sessionId === activeSessionId && (
              <div className="flex flex-col items-end gap-1">
                <UserMsg
                  status={pendingMessage.status}
                  content={pendingMessage.content}
                />
                {pendingMessage.status === "error" && (
                  <span className="text-xs text-status-offline px-1">
                    {pendingMessage.error}
                  </span>
                )}
              </div>
            )}
          {!preview && livePhase && (
            <LivePhaseStatus phase={livePhase} />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-3xl mx-auto">
          {compactNotice && (
            <div
              role="status"
              className="mb-2.5 rounded-xl border border-status-online/30 bg-status-online/10 px-3.5 py-2 text-xs text-status-online"
            >
              {compactNotice}
            </div>
          )}
          {showLimitBanner && (
            <ChatLimitBanner
              messageCount={countSinceCompact}
              limit={CHAT_MESSAGE_LIMIT}
              compacting={compacting}
              error={compactError}
              onCompact={() => void handleCompact()}
              onNewChat={() => router.push("/chat")}
            />
          )}
          {!preview && <DeviceSelectorBar />}
          <InputSendBox
            value={input}
            onChange={setInput}
            onSend={handleSend}
            onStop={handleStop}
            isRunning={isWorking}
            disabled={preview || isAtLimit}
            placeholder={
              isAtLimit
                ? "Message limit reached — compact or start a new chat..."
                : "Message Nexus..."
            }
            tokenUsage={tokenUsage}
          />
        </div>
      </div>
    </main>
  );
}
