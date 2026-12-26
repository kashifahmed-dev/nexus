"use client";

import Link from "next/link";
import { ArrowUpRight, Command, Cpu, ImageIcon, Wifi } from "lucide-react";

const SHORTCUTS = [
  { href: "/chat", label: "New Chat", Icon: Command },
  { href: "/devices", label: "Devices", Icon: Cpu },
  { href: "/images", label: "Screenshots", Icon: ImageIcon },
  { href: "/mcp", label: "MCP Access", Icon: Wifi },
];

export default function DashboardShortcuts({
  onlineDevices,
}: {
  onlineDevices: number;
}) {
  return (
    <section aria-label="Quick navigation" className="pt-8">
      <p className="mb-3 text-[10px] font-medium tracking-[0.18em] text-brand-glow/35 uppercase">
        Jump to
      </p>

      <div className="divide-y divide-brand-glow/[0.06] border-y border-brand-glow/[0.08]">
        {SHORTCUTS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center justify-between px-1.5 py-2.5 text-[13px] text-brand-glow/70 transition-colors hover:bg-brand-glow/[0.035] hover:text-brand-glow"
          >
            <span className="flex items-center gap-2.5">
              <Icon
                size={14}
                className="text-brand-glow/40 transition-colors group-hover:text-brand-glow/85"
              />
              <span>{label}</span>
            </span>
            <ArrowUpRight
              size={13}
              className="text-brand-glow/20 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-glow/70"
            />
          </Link>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-2 font-mono text-[10px] text-brand-glow/35">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            onlineDevices > 0 ? "bg-status-online" : "bg-brand-glow/25"
          }`}
        />
        <span>
          {onlineDevices > 0
            ? `${onlineDevices} live socket${onlineDevices === 1 ? "" : "s"} active`
            : "no active device sockets"}
        </span>
      </p>
    </section>
  );
}
