import { IconMessageCircle } from "@tabler/icons-react";
export interface SidebarChatSession {
  id: string;
  title: string;
  updatedAt?: string;
}
export default function SidebarRecentChats({
  chats,
  activeChatId,
  onOpenChat,
}: {
  chats: SidebarChatSession[];
  activeChatId?: string | null;
  onOpenChat?: (id: string) => void;
}) {
  return (
    <section className="mt-5 flex min-h-0 flex-1 flex-col border-t border-brand-glow/[0.08] pt-4">
      <div className="mb-2 flex justify-between px-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-glow/50">
          Recent chats
        </span>
        <span className="font-mono text-[10px] text-brand-glow/40">
          {chats.length}
        </span>
      </div>
      <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto pr-1">
        {chats.map((c) => (
          <button
            key={c.id}
            onClick={() => onOpenChat?.(c.id)}
            title={c.title}
            aria-current={activeChatId === c.id ? "page" : undefined}
            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs ${activeChatId === c.id ? "bg-brand-glow/[0.09] text-brand-glow" : "text-brand-glow/65 hover:bg-brand-glow/[0.05] hover:text-brand-glow/95 90"}`}
          >
            <IconMessageCircle size={15} className="shrink-0 text-brand-glow/50" />
            <span className="min-w-0 flex-1 truncate">{c.title}</span>
          </button>
        ))}
        {!chats.length && (
          <p className="px-2 py-5 text-center text-xs text-brand-glow/40">
            Your conversations will appear here.
          </p>
        )}
      </div>
    </section>
  );
}
