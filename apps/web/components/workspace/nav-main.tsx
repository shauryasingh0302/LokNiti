"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ClipboardCheck,
  FileText,
  Gavel,
  LandPlot,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  Rocket,
  ShoppingBag,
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

const mainMenuItems: NavItem[] = [
  { id: "dashboard", title: "Workspace", url: "/workspace", icon: LayoutDashboard },
  { id: "challenges", title: "Challenges", url: "/challenges", icon: FileText },
  { id: "projects", title: "Projects", url: "/workspace/projects", icon: Rocket },
  { id: "review-queue", title: "Review Queue", url: "/workspace/review-queue", icon: ClipboardCheck },
  { id: "marketplace", title: "Marketplace", url: "/workspace/marketplace", icon: ShoppingBag },
  { id: "incubation", title: "Incubation", url: "/workspace/incubation", icon: Lightbulb },
  {
    id: "audit",
    title: "Audit Trail",
    url: "/workspace/audit",
    icon: Gavel,
    roles: ["government", "admin"],
  },
  {
    id: "government",
    title: "Government Dashboard",
    url: "/workspace/government",
    icon: LandPlot,
    roles: ["government", "admin"],
  },
  { id: "scorecard", title: "Impact Scorecard", url: "/dashboard", icon: ListChecks },
];

export function NavMain() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const items = mainMenuItems.filter((item) => !item.roles || (role && item.roles.includes(role)));

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Navigation</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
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
}
