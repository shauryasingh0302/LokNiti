"use client";

import Link from "next/link";
import {
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  useSidebar,
} from "@repo/ui/components/sidebar";
import { LokNitiMonogram, LokNitiWordmark } from "../brand";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

export function AppSidebar() {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <>
      <SidebarHeader>
        <Link
          href="/"
          aria-label="LokNiti home"
          className="flex items-center justify-center rounded-lg px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {isCollapsed ? (
            <>
              <LokNitiMonogram className="size-6 rounded-md bg-sidebar-foreground text-[10px] text-sidebar" />
              {/* The monogram is decorative; keep the brand name available to
                  screen readers, as the icon it replaced did via its alt text. */}
              <span className="sr-only">LokNiti</span>
            </>
          ) : (
            /* The wordmark is the logo, so there is no icon + label pair to
               align — just the lockup, coloured from the sidebar token set. */
            <span className="flex w-full items-center rounded-lg px-2 py-1.5">
              <LokNitiWordmark className="text-[15px] text-sidebar-foreground" />
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <NavMain />
      </SidebarContent>

      <SidebarFooter>
        {!isCollapsed && (
          <div className="border-t bg-sidebar-accent/30 p-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-muted-foreground text-xs">
                  Civic Accountability Platform
                </p>
              </div>

              <NavUser size="sm" />
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="flex justify-center">
            <NavUser size="sm" />
          </div>
        )}
      </SidebarFooter>
    </>
  );
}