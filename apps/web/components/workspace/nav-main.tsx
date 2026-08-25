"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  FileText,
  ListChecks,
  LandPlot,
  ClipboardCheck,
  Bell,
  Gavel,
  User,
  Settings,
  ShieldAlert,
} from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@repo/ui/components/sidebar";
import { authClient } from "@repo/auth";

interface NavItem {
  id: string;
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const groups: NavGroup[] = [
  {
    label: "Main",
    items: [
      { id: "home", title: "Home", url: "/workspace", icon: LayoutDashboard },
      { id: "report-issue", title: "Report an Issue", url: "/challenges/new", icon: FileText },
      { id: "issues", title: "Browse Issues", url: "/challenges", icon: ListChecks },
      { id: "map", title: "Map View", url: "/workspace/map", icon: LandPlot },
      { id: "my-reports", title: "My Reports", url: "/workspace/my-reports", icon: ClipboardCheck },
      { id: "notifications", title: "Notifications", url: "/workspace/notifications", icon: Bell },
    ],
  },
  {
    label: "Accountability",
    items: [
      { id: "authorities", title: "Authorities", url: "/workspace/authorities", icon: Gavel },
      { id: "scorecard", title: "Leaderboard", url: "/workspace/scorecard", icon: ListChecks },
    ],
  },
  {
    label: "Profile",
    items: [
      { id: "profile", title: "My Profile", url: "/workspace/profile", icon: User },
      { id: "settings", title: "Settings", url: "/workspace/settings", icon: Settings },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        id: "government",
        title: "Government Dashboard",
        url: "/workspace/government",
        icon: ShieldAlert,
        roles: ["government", "admin"],
      },
      {
        id: "audit",
        title: "Audit Trail",
        url: "/workspace/audit",
        icon: Gavel,
        roles: ["government", "admin"],
      },
      {
        id: "review-queue",
        title: "Review Queue",
        url: "/workspace/review-queue",
        icon: ClipboardCheck,
        roles: ["government", "admin"],
      },
    ],
  },
];

export function NavMain() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  return (
    <>
      {groups.map((group) => {
        // Only show group if it has items visible to the current role
        const visibleItems = group.items.filter(
          (item) => !item.roles || (role && item.roles.includes(role))
        );

        if (visibleItems.length === 0) return null;

        return (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {visibleItems.map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <Link href={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        <span className="font-normal">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        );
      })}
    </>
  );
}
