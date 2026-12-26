"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
  IconArrowUpRight,
  IconBrandGithub,
  IconDeviceDesktop,
  IconEdit,
  IconLayoutDashboard,
  IconLayoutSidebarLeftExpand,
  IconLayoutSidebarRight,
  IconMenu2,
  IconMessageAi,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";
import nexusLogo from "@/assets/nexus_main_logo.ico";
import { GithubUrl } from "@/lib/links";

type NavLinkItem = {
  title: string;
  href: string;
  icon: React.ReactNode;
};

const NAV_LINKS: NavLinkItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: <IconLayoutDashboard size={16} stroke={1.7} />,
  },
  {
    title: "Chat",
    href: "/chat",
    icon: <IconMessageAi size={16} stroke={1.7} />,
  },
  {
    title: "Devices",
    href: "/devices",
    icon: <IconDeviceDesktop size={16} stroke={1.7} />,
  },
];

const LANDING_LINKS = [
  { label: "Nexus MCP", href: "#mcp" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Security", href: "#security" },
];

export type NavBarProps = {
  sidebarCollapsed?: boolean;
  leftSidebarOpen?: boolean;
  onToggleLeftSidebar?: () => void;
  onToggleRightPanel?: () => void;
};

const NavBar = ({
  leftSidebarOpen = false,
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
  const currentPage =
    NAV_LINKS.find(
      (item) => pathname === item.href || pathname.startsWith(item.href + "/"),
    )?.title ?? "Workspace";

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={[
        "relative z-40 w-full shrink-0 border-b backdrop-blur-xl",
        "border-brand-glow/[0.07] bg-brand-base/85",
        isLanding ? "border-transparent bg-transparent" : "",
      ].join(" ")}
    >
      <div
        className={[
          "mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-6",
          isLanding ? "h-[72px] max-w-7xl" : "w-full",
        ].join(" ")}
      >
        <div className="flex min-w-0 items-center">
          {(isLanding || isAuthPage) && (
            <Link href="/" className="group inline-flex items-center gap-2.5">
              <Image
                src={nexusLogo}
                alt="Nexus"
                width={32}
                height={32}
                priority
                className="size-8 object-contain transition-transform group-hover:scale-105"
              />
              <span className="font-shoulders text-xl font-bold tracking-[0.14em] text-brand-glow transition-colors group-hover:text-brand-glow/75">
                NEXUS
                <span className="ml-1 align-top font-sans text-[9px] font-medium tracking-[0.16em] text-brand-glow/40">
                  AI
                </span>
              </span>
            </Link>
          )}

          {!isLanding && !isAuthPage && (
            <div className="flex min-w-0 items-center gap-2.5">
              {onToggleLeftSidebar && (
                <button
                  type="button"
                  onClick={onToggleLeftSidebar}
                  aria-label={
                    leftSidebarOpen ? "Close sidebar" : "Open sidebar"
                  }
                  aria-expanded={leftSidebarOpen}
                  title={leftSidebarOpen ? "Close sidebar" : "Open sidebar"}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-glow/[0.08] text-brand-glow/70 transition-colors hover:bg-brand-glow/[0.06] hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 md:hidden cursor-pointer"
                >
                  <IconLayoutSidebarLeftExpand size={18} stroke={1.7} />
                </button>
              )}
              <div className="flex min-w-0 flex-col justify-center leading-none">
                <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-glow/35">
                  Nexus workspace
                </span>
                <span className="mt-1 truncate text-[13px] font-medium text-brand-glow/85">
                  {currentPage}
                </span>
              </div>
            </div>
          )}
        </div>

        {isLanding && (
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {LANDING_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs text-brand-glow/55 transition-colors hover:text-brand-glow focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-glow"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {visibleLinks.length > 0 && (
          <nav
            aria-label="Workspace navigation"
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex"
          >
            {visibleLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "relative inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active
                      ? "text-brand-glow"
                      : "text-brand-glow/50 hover:bg-brand-glow/[0.045] hover:text-brand-glow/85",
                  ].join(" ")}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 -z-10 rounded-lg bg-brand-glow/[0.08]"
                    />
                  )}
                  <span
                    className={
                      active ? "text-brand-glow" : "text-brand-glow/55"
                    }
                  >
                    {item.icon}
                  </span>
                  {item.title}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-x-3 -bottom-[9px] h-px bg-brand-glow/75"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {isLanding && (
            <>
              <a
                href={GithubUrl}
                download
                title="Download Nexus Desktop for Windows"
                aria-label="Download Nexus Desktop for Windows"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-brand-glow/85 transition-colors  hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:px-3"
              >
                <IconBrandGithub size={17} stroke={1.8} />
                <span className="hidden sm:inline">Github</span>
                <IconArrowUpRight
                  className="hidden sm:inline"
                  size={15}
                  stroke={1.8}
                />
              </a>
            </>
          )}

          {isLanding && (
            <>
              {!token && (
                <Link
                  href="/auth/login"
                  className="hidden min-h-10 items-center rounded-lg px-3 text-xs font-medium text-brand-glow/60 transition-colors hover:bg-brand-glow/[0.05] hover:text-brand-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-glow sm:inline-flex"
                >
                  Sign in
                </Link>
              )}
              <Link
                href={token ? "/dashboard" : "/auth/register"}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-glow px-4 text-xs font-semibold text-brand-base transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-glow"
              >
                {token ? "Open dashboard" : "Get started"}
                <span aria-hidden="true">→</span>
              </Link>
            </>
          )}

          {isChatPage && (
            <Link
              href="/chat"
              aria-label="New chat"
              title="New chat"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-glow/[0.1] bg-brand-glow/[0.03] px-2.5 text-xs font-medium text-brand-glow/75 transition hover:border-brand-glow/20 hover:bg-brand-glow/[0.08] hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <IconEdit size={15} stroke={1.8} />
              <span className="hidden sm:inline">New chat</span>
            </Link>
          )}

          {isChatPage && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              aria-label="Toggle device inspector panel"
              title="Toggle device inspector"
              className="inline-flex size-9 items-center justify-center rounded-lg text-brand-glow/55 transition-colors hover:bg-brand-glow/[0.07] hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <IconLayoutSidebarRight size={18} stroke={1.7} />
            </button>
          )}

          {visibleLinks.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-brand-glow/[0.08] text-brand-glow/70 transition-colors hover:bg-brand-glow/[0.06] hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 md:hidden"
            >
              {mobileOpen ? <IconX size={18} /> : <IconMenu2 size={18} />}
            </button>
          )}
        </div>
      </div>

      {mobileOpen && visibleLinks.length > 0 && (
        <nav
          aria-label="Mobile workspace navigation"
          className="absolute inset-x-0 top-full border-b border-brand-glow/[0.08] bg-brand-surface/98 px-4 py-2 shadow-xl shadow-black/20 backdrop-blur-xl md:hidden"
        >
          {visibleLinks.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={[
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                  active
                    ? "bg-brand-glow/[0.08] text-brand-glow"
                    : "text-brand-glow/60 hover:bg-brand-glow/[0.05] hover:text-brand-glow",
                ].join(" ")}
              >
                <span
                  className={active ? "text-brand-glow" : "text-brand-glow/50"}
                >
                  {item.icon}
                </span>
                {item.title}
                {active && (
                  <span className="ml-auto size-1.5 rounded-full bg-brand-glow" />
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
};

export default NavBar;
