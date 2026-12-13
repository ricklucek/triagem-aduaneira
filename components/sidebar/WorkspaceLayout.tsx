"use client";

import { Suspense, type ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import type { SidebarNavigation } from "./sidebar-types";

export function WorkspaceLayout({
  navigation,
  header,
  children,
  settings = false,
}: {
  navigation: SidebarNavigation;
  header: ReactNode;
  children: ReactNode;
  settings?: boolean;
}) {
  return (
    <SidebarProvider
      className="bg-background text-foreground print:block print:[&>[data-slot=sidebar]]:hidden"
      style={
        {
          "--sidebar-width": "14rem",
          "--sidebar-width-icon": "3.5rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar navigation={navigation} settings={settings} />
      <SidebarInset className="min-w-0">
        {header}
        <Suspense>
          <div className="flex min-w-0 flex-1">{children}</div>
        </Suspense>
      </SidebarInset>
    </SidebarProvider>
  );
}
