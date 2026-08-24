"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ClipboardCheck, FileText, LayoutDashboard, ListChecks } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@repo/ui/components/sidebar";

const mainMenuItems = [
  {
    id: "dashboard",
    title: "Workspace",
    url: "/workspace",
    icon: LayoutDashboard,
  },
  {
    id: "challenges",
    title: "Challenges",
    url: "/challenges",
    icon: FileText,
  },
  {
    id: "review-queue",
    title: "Review Queue",
    url: "/workspace/review-queue",
    icon: ClipboardCheck,
  },
  {
    id: "scorecard",
    title: "Impact Scorecard",
    url: "/dashboard",
    icon: ListChecks,
  },
];

export function NavMain() {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Navigation</SidebarGroupLabel>
      <SidebarMenu>
        {mainMenuItems.map((item) => {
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
