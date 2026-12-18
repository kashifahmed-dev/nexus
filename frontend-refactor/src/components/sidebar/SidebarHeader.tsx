import { IconLayoutSidebarLeftCollapse, IconSearch } from "@tabler/icons-react";
export default function SidebarHeader({
  onSearch,
  onCollapse,
}: {
  onSearch: () => void;
  onCollapse?: () => void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.08] px-2 pb-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-sm font-black text-black">
          N
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold text-white">Nexus</span>
          <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-zinc-500">
            v3
          </span>
        </div>
      </div>
      <div className="flex gap-1">
        <button
          onClick={onSearch}
          title="Search"
          aria-label="Search"
          className="sidebar-icon-button"
        >
          <IconSearch size={17} />
        </button>
        <button
          onClick={onCollapse}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="sidebar-icon-button"
        >
          <IconLayoutSidebarLeftCollapse size={17} />
        </button>
      </div>
    </header>
  );
}
