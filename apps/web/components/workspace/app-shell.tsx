import { SidebarProvider, Sidebar, SidebarInset } from "@repo/ui/components/sidebar";
import { AppSidebar } from "./app-sidebar";
import { WorkspaceHeader } from "./workspace-header";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider defaultOpen={true}>
      <Sidebar collapsible="icon">
        <AppSidebar />
      </Sidebar>
      <SidebarInset>
        <WorkspaceHeader />
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
