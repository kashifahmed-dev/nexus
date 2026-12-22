import Image from "next/image";
import { IconLayoutSidebarLeftCollapse } from "@tabler/icons-react";
import nexusLogo from "@/assets/nexus_main_logo.ico";
import { NEXUS_VERSION } from "@/lib/links";
export default function SidebarHeader({
  // onSearch,
  onCollapse,
}: {
  onSearch: () => void;
  onCollapse?: () => void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-brand-glow/8 px-2 pb-3">
      <div className="flex items-center gap-2.5">
        <Image
          src={nexusLogo}
          alt="Nexus"
          width={32}
          height={32}
          priority
          className="h-8 w-8 shrink-0 object-contain"
        />
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold text-brand-glow">
            Nexus
          </span>
          <span className="rounded border border-brand-glow/10 px-1.5 py-0.5 font-mono text-[9px] text-brand-glow/50">
            {NEXUS_VERSION}
          </span>
        </div>
      </div>
      <div className="flex gap-1">
        {/* <button
          onClick={onSearch}
          title="Search"
          aria-label="Search"
          className="sidebar-icon-button"
        >
          <IconSearch size={17} />
        </button> */}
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
