"use client";

import { IconMessageCircle, IconPlus } from "@tabler/icons-react";

export interface SidebarChatSession {
  id: string;
  title: string;
  updatedAt?: string;
}

export default function SidebarRecentChats({
  chats,
  activeChatId,
  onOpenChat,
  onNewChat,
}: {
  chats: SidebarChatSession[];
  activeChatId?: string | null;
  onOpenChat?: (id: string) => void;
  onNewChat?: () => void;
}) {
  return (
    <section className="mt-4 flex min-h-0 flex-1 flex-col border-t border-brand-glow/[0.08] pt-3.5">
      <div className="mb-2 flex items-center justify-between gap-2 px-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-glow/50">
            Recent chats
          </span>
          <span className="rounded bg-brand-glow/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-brand-glow/45">
            {chats.length}
          </span>
        </div>

        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            title="New chat"
            aria-label="New chat"
            className="inline-flex h-6 items-center gap-1 rounded-md border border-brand-glow/[0.1] bg-brand-glow/[0.03] px-2 text-[10px] font-medium text-brand-glow/75 transition hover:border-brand-glow/25 hover:bg-brand-glow/[0.08] hover:text-brand-glow active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-glow/40 cursor-pointer"
          >
            <IconPlus size={12} stroke={2.2} />
            <span>New</span>
          </button>
        )}
      </div>

      <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto pr-1">
        {chats.map((c) => {
          const isActive = activeChatId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpenChat?.(c.id)}
              title={c.title}
              aria-current={isActive ? "page" : undefined}
              className={`group flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-glow/40 cursor-pointer ${
                isActive
                  ? "border-brand-glow/[0.08] bg-brand-glow/[0.08] text-brand-glow font-medium"
                  : "border-transparent text-brand-glow/60 hover:bg-brand-glow/[0.045] hover:text-brand-glow/95"
              }`}
            >
              <IconMessageCircle
                size={14}
                className={`shrink-0 transition-colors ${
                  isActive
                    ? "text-brand-glow/85"
                    : "text-brand-glow/40 group-hover:text-brand-glow/70"
                }`}
              />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
            </button>
          );
        })}
        {!chats.length && (
          <p className="px-2 py-5 text-center text-xs text-brand-glow/40">
            Your conversations will appear here.
          </p>
        )}
      </div>
    </section>
  );
}
