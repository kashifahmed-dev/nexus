import {
  IconDeviceDesktop,
  IconEdit,
  IconPhoto,
  IconPlugConnected,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
export default function SidebarNavigation({
  devicesOpen,
  onDevicesToggle,
  onlineDeviceCount,
  onNewChat,
  onNavigate,
}: {
  devicesOpen: boolean;
  onDevicesToggle: () => void;
  onlineDeviceCount: number;
  onNewChat?: () => void;
  onNavigate: (page: string) => void;
}) {
  const base =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-glow/50";
  return (
    <nav className="flex shrink-0 flex-col gap-1 pt-3">
      <button
        onClick={onNewChat}
        className={
          base +
          " mb-1 border border-brand-glow/20 bg-brand-glow text-brand-base hover:bg-brand-glow/90"
        }
      >
        <IconEdit size={17} />
        <span className="font-semibold">New chat</span>
        <span className="ml-auto text-[10px] text-brand-glow/50">⌘ K</span>
      </button>
      <button
        onClick={() => onNavigate("images")}
        className={
          base + " text-brand-glow/65 hover:bg-brand-glow/[0.06] hover:text-brand-glow"
        }
      >
        <IconPhoto size={17} />
        Images
      </button>
      <button
        onClick={() => onNavigate("mcp")}
        className={
          base + " text-brand-glow/65 hover:bg-brand-glow/[0.06] hover:text-brand-glow"
        }
      >
        <IconPlugConnected size={17} />
        MCP Connect
      </button>
      <button
        onClick={onDevicesToggle}
        aria-expanded={devicesOpen}
        aria-controls="sidebar-device-list"
        className={
          base + " text-brand-glow/65 hover:bg-brand-glow/[0.06] hover:text-brand-glow"
        }
      >
        <IconDeviceDesktop size={17} />
        Devices
        <span className="ml-auto flex items-center gap-2 text-[10px] text-brand-glow/50">
          <span
            className={onlineDeviceCount ? "text-status-online" : "text-brand-glow/50"}
          >
            {onlineDeviceCount} online
          </span>
          {devicesOpen ? (
            <IconChevronUp size={14} />
          ) : (
            <IconChevronDown size={14} />
          )}
        </span>
      </button>
    </nav>
  );
}
