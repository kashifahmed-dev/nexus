"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

export type SideButtonStatus = {
  value: string | number;
  label?: string;
  color?: "purple" | "green" | "amber" | "neutral";
};

type SideButtonProps = {
  label: string;
  icon: ReactNode;
  routeLink: string;
  collapsed?: boolean;
  active?: boolean;
  expanded?: boolean;
  onClick?: () => void;
  statuses?: SideButtonStatus[];
  children?: ReactNode;
};

const statusColors: Record<NonNullable<SideButtonStatus["color"]>, string> = {
  purple: "bg-purple-500",
  green: "bg-emerald-600",
  amber: "bg-amber-500",
  neutral: "bg-white/20",
};

export default function SideButton({
  label,
  icon,
  routeLink,
  collapsed = false,
  active = false,
  expanded = false,
  onClick,
  statuses = [],
  children,
}: SideButtonProps) {
  const router = useRouter();
  const handleRoute = () => {
    router.push(routeLink);
  };
  return (
    <div className="w-full" onClick={handleRoute}>
      <button
        type="button"
        onClick={onClick}
        aria-label={collapsed ? label : undefined}
        aria-expanded={children ? expanded : undefined}
        className={`group relative flex min-h-[58px] w-full items-center gap-4 rounded-lg px-4 text-left text-white transition-colors hover:bg-black/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300 ${
          active ? "bg-[#33216d]" : "bg-transparent"
        } ${collapsed ? "justify-center px-0" : ""}`}
      >
        {active && (
          <span className="absolute bottom-1 left-0 top-1 w-1 rounded-full bg-purple-300" />
        )}
        <span className="flex shrink-0 items-center justify-center [&>svg]:h-8 [&>svg]:w-8">
          {icon}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">
              {label}
            </span>
            {statuses.length > 0 && (
              <span className="flex shrink-0 items-center gap-2">
                {statuses.map((status, index) => (
                  <span
                    key={`${status.label ?? "status"}-${index}`}
                    title={status.label}
                    aria-label={
                      status.label
                        ? `${status.label}: ${status.value}`
                        : undefined
                    }
                    className={`min-w-7 rounded-sm px-1.5 py-0.5 text-center text-sm font-bold leading-5 ${statusColors[status.color ?? "purple"]}`}
                  >
                    {status.value}
                  </span>
                ))}
              </span>
            )}
            {children && (
              <ChevronDown
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            )}
          </>
        )}
        {collapsed && statuses.length > 0 && (
          <span className="absolute bottom-1 right-1 rounded-full bg-purple-500 px-1 text-[10px] font-bold leading-4">
            {statuses[0].value}
          </span>
        )}
      </button>
      {!collapsed && expanded && children && (
        <div className="ml-12 mt-1 flex flex-col gap-1 border-l border-white/20 pl-3">
          {children}
        </div>
      )}
    </div>
  );
}
