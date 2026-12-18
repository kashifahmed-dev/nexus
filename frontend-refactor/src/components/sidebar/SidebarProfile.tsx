import { IconSettings } from "@tabler/icons-react";
export default function SidebarProfile({
  name,
  email,
  onSettings,
}: {
  name?: string | null;
  email?: string | null;
  onSettings: () => void;
}) {
  const initials = name?.trim().slice(0, 2).toUpperCase() || "NX";
  return (
    <footer className="mt-3 shrink-0 border-t border-brand-glow/[0.08] pt-3">
      <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-glow/15 bg-brand-glow text-[10px] font-bold text-brand-base">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium text-brand-glow/90">
            {name || "Nexus User"}
          </span>
          <span className="mt-0.5 block truncate text-[10px] text-brand-glow/50">
            {email || "Signed in"}
          </span>
        </span>
        <button
          onClick={onSettings}
          aria-label="Account settings"
          title="Account settings"
          className="sidebar-icon-button"
        >
          <IconSettings size={16} />
        </button>
      </div>
    </footer>
  );
}
