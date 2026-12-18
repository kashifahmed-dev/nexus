"use client";

import React, { useState } from "react";
import {
  IconDeviceDesktop,
  IconLayoutDashboard,
  IconLayoutSidebarRight,
  IconMenu2,
  IconMessageAi,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";

type NavLinkItem = {
  title: string;
  href: string;
  icon: React.ReactNode;
};

const NAV_LINKS: NavLinkItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: <IconLayoutDashboard size={15} stroke={1.8} />,
  },
  {
    title: "Chat",
    href: "/chat",
    icon: <IconMessageAi size={15} stroke={1.8} />,
  },
  {
    title: "Devices",
    href: "/devices",
    icon: <IconDeviceDesktop size={15} stroke={1.8} />,
  },
];

export type NavBarProps = {
  sidebarCollapsed?: boolean;
  onToggleLeftSidebar?: () => void;
  onToggleRightPanel?: () => void;
};

const NavBar = ({
  sidebarCollapsed,
  onToggleLeftSidebar,
  onToggleRightPanel,
}: NavBarProps) => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const token = useAuthStore((state) => state.token);

  const isAuthPage = pathname.startsWith("/auth");
  const isLanding = pathname === "/";
  const isChatPage = pathname.startsWith("/chat");
  const visibleLinks = isLanding || isAuthPage ? [] : NAV_LINKS;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="w-full shrink-0 z-50 backdrop-blur-xl bg-brand-base/80 border-b border-brand-glow/[0.06]">
      <div className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-6 ${isLanding ? "h-[72px] max-w-7xl" : "w-full"}`}>
        <div className="flex items-center gap-3">
          {(isLanding || isAuthPage) && (
            <Link href="/" className="flex items-center gap-2.5 group">
              <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-[10px] border border-brand-glow/20 bg-brand-glow text-[17px] font-bold leading-none text-brand-base  transition-transform group-hover:scale-105">N</span>
              <span className="font-shoulders font-bold text-xl tracking-[0.14em] text-brand-glow transition-colors group-hover:text-brand-glow/75">
                NEXUS<span className="ml-1 align-top font-sans text-[9px] font-medium tracking-[0.16em] text-brand-glow/40">AI</span>
              </span>
            </Link>
          )}

          {/* {!isLanding && !isAuthPage && onToggleLeftSidebar && (
            <button
              type="button"
              onClick={onToggleLeftSidebar}
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <IconLayoutSidebar size={18} stroke={1.8} />
            </button>
          )} */}
        </div>

        {isLanding && (
          <nav aria-label="Main navigation" className="hidden items-center gap-4 lg:gap-7 md:flex">
            <Link href="#mcp" className="text-xs text-brand-glow/55 transition-colors hover:text-brand-glow focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Nexus MCP</Link>
            <Link href="#capabilities" className="text-xs text-brand-glow/55 transition-colors hover:text-brand-glow focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Capabilities</Link>
            <Link href="#how-it-works" className="text-xs text-brand-glow/55 transition-colors hover:text-brand-glow focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">How it works</Link>
            <Link href="#security" className="text-xs text-brand-glow/55 transition-colors hover:text-brand-glow focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Security</Link>
          </nav>
        )}

        {visibleLinks.length > 0 && (
          <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-brand-surface/80 border border-white/10">
            {visibleLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                    active
                      ? "bg-brand/25 text-white border border-brand/45 shadow-sm shadow-black/60"
                      : "text-white/60 hover:text-white hover:bg-white/[0.05] border border-transparent"
                  }`}
                >
                  <span className={active ? "text-brand-glow" : ""}>
                    {item.icon}
                  </span>
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {isLanding && (
            <>
              {!token && <Link href="/auth/login" className="hidden min-h-10 items-center px-3 text-xs font-medium text-brand-glow/60 transition-colors hover:text-brand-glow focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex">Sign in</Link>}
              <Link href={token ? "/dashboard" : "/auth/register"} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-glow px-4 text-xs font-semibold text-brand-base transition-colors hover:bg-brand-glow/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {token ? "Open dashboard" : "Get started"} <span aria-hidden="true">→</span>
              </Link>
            </>
          )}
          {isChatPage && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              aria-label="Toggle device inspector panel"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <IconLayoutSidebarRight size={18} stroke={1.8} />
            </button>
          )}

          {visibleLinks.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              className="md:hidden w-9 h-9 rounded-lg bg-brand-card border border-white/10 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
            >
              {mobileOpen ? <IconX size={18} /> : <IconMenu2 size={18} />}
            </button>
          )}
        </div>
      </div>

      {mobileOpen && visibleLinks.length > 0 && (
        <div className="md:hidden border-t border-white/[0.06] bg-brand-surface/95 px-4 py-3 flex flex-col gap-1.5">
          {visibleLinks.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand/20 text-white border border-brand/40"
                    : "text-white/65 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={active ? "text-brand-glow" : ""}>
                  {item.icon}
                </span>
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};

export default NavBar;
