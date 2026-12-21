import { cn } from "../../../../../lib/utils";
import { ChevronRight } from "lucide-react";
import { ChildItem } from "../sidebaritems";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import type React from "react";
import { SidebarMenuButton } from "../../../../../components/ui/sidebar";
import { Badge } from "../../../../../components/ui/badge";

interface NavItemProps {
  item: ChildItem;
  hasChildren: boolean;
  className?: string;
  isActive?: boolean;
  status?: { title: string; ariaLabel: string };
  count?: string;
  countLabel?: string;
  render?: React.ReactElement;
}

export function navItemTooltip(name: string, statusTitle?: string) {
  return <span className="flex flex-col"><span>{name}</span>{statusTitle ? <span className="text-xs opacity-75">{statusTitle}</span> : null}</span>;
}

export default function NavItem({
  item,
  hasChildren,
  className,
  isActive,
  status,
  count,
  countLabel,
  render,
}: NavItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const ariaLabel = status?.ariaLabel
    ? status.ariaLabel.toLocaleLowerCase().startsWith(`${item.name.toLocaleLowerCase()}:`)
      ? status.ariaLabel
      : `${item.name}: ${status.ariaLabel}`
    : item.name;

  // Owner ruling, 2026-09-27, accessibility touch-target fix - see
  // docs/BACKLOG.md SHELL-09. Preserve the sidebar's 40px row appearance;
  // 48px link rows are applied by nav-collapse, where the real anchors live.
  return (

    <SidebarMenuButton render={render ?? <motion.div
      className={cn("relative flex items-center gap-3 w-full group group-data-[state=collapsed]:px-2.5 px-3 py-2 my-0.5 transition-all duration-200 rounded-md",
        isActive && "bg-primary/10 text-primary font-medium", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={ariaLabel}
    />} tooltip={{ children: navItemTooltip(item.name, status?.title) }} isActive={isActive} aria-label={ariaLabel}>
      <AnimatePresence>

        {isHovered && (
          <motion.div
            layoutId="nav-hover-bg"
            className="absolute inset-0 bg-primary/5  rounded-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 35 }}
          />
        )}
      </AnimatePresence>

      <span className={"relative flex items-center gap-2 w-full  rounded-md "}>
        {/* Icon */}
        {item.icon && (
          <item.icon className={`h-4 w-4 ${item.color ?? ""}`} />
        )}

        {/* Name */}
        <span className="font-medium hide-menu">{item.name}</span>

        {count !== undefined && (
          <Badge aria-label={countLabel} className="ms-auto min-w-5 px-1 tabular-nums">
            {count}
          </Badge>
        )}

        {/* Badge */}
        {item.badge && (
          <span
            className={`ms-auto  hide-menu text-xs rounded-full px-2 py-0.5 ${item.badgeType === "filled"
              ? "bg-primary text-primary-foreground"
              : "border border-primary text-primary"
              }`}
          >
            {item.badgeContent}
          </span>
        )}

        {/* Chevron only if it has children */}
        {hasChildren && (
          <ChevronRight className="ms-auto h-4 w-4 transition-transform duration-200 group-open/nav:rotate-90 hide-menu" />
        )}
      </span>
    </SidebarMenuButton>
  );
}
