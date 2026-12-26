import ChatView from "@/components/chat/ChatView";

export default function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[720px]">
      <div className="h-[400px] overflow-hidden rounded-2xl border border-white/[0.13] bg-brand-base shadow-[0_36px_120px_rgba(0,0,0,0.62)] sm:h-[470px]">
        <ChatView preview />
      </div>
      <p className="mt-3 text-center text-[10px] text-white/40">
        The Nexus chat interface · sample conversation
      </p>
    </div>
  );
}
