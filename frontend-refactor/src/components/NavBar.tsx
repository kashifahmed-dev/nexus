"use client";
import {
  IconDeviceDesktop,
  IconLayoutDashboard,
  IconMessageAi,
} from "@tabler/icons-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import React from "react";

const MiddleLinks = ({
  links,
}: {
  links: {
    title: string;
    href: string;
    icon?: React.ReactNode;
  }[];
}) => {
  return (
    <div className="hidden md:flex justify-center items-center gap-6 lg:gap-8 text-sm font-medium">
      {links.map((item, i) => (
        <div key={i} className="flex justify-center items-center gap-3">
          <span>{item?.icon}</span>
          <Link
            key={item.title}
            href={item.href !== "/" ? item.href : "/auth/login"}
          >
            {item.title}
          </Link>
        </div>
      ))}
    </div>
  );
};
const LeftLinks = () => {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <Image
        width={32}
        height={32}
        unoptimized
        src="https://i.ibb.co/NgXjccp7/Neon-Purple-Orbital-N-Emblem.png"
        alt="Logo Image"
      />
      <span className="font-bold text-lg tracking-wider text-brand-glow">Nexus</span>
    </Link>
  );
};
const NAV_LINKS = [
  { title: "Dashboard", href: "/dashboard", icon: <IconLayoutDashboard /> },
  { title: "Chat", href: "/chat", icon: <IconMessageAi /> },
  { title: "Devices", href: "/Devices", icon: <IconDeviceDesktop /> },
];
const NavBar = () => {
  const pathname = usePathname();
  const isAuthPage = pathname.startsWith("/auth");
  const visibleLinks = pathname === "/" || isAuthPage ? [] : NAV_LINKS;

  return (
    <nav className="w-full shrink-0 z-50 backdrop-blur-md bg-brand-base/80 border-b border-purple-500/10">
      <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
        <LeftLinks />
        <MiddleLinks links={visibleLinks} />
      </div>
    </nav>
  );
};

export default NavBar;
