"use client";

import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { scopeSidebarNavigation } from "@/components/sidebar/sidebar-navigation";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAuthSession } from "@/lib/auth/session-storage";
import { homePages } from "@/lib/auth/home-page";
import { ReactNode, Suspense } from "react";

export default function Layout({
  children,
  header,
}: {
  children: ReactNode;
  header: ReactNode;
}) {
  const role = useAuthSession()?.user.role;
  const hasDashboard =
    role && homePages(role).some((page) => page.id === "dashboard");
  const navigation = {
    ...scopeSidebarNavigation,
    navMain: scopeSidebarNavigation.navMain.filter(
      (item) => item.url !== "/scope/dashboard" || hasDashboard,
    ),
  };

  return (
    <SidebarProvider className="relative h-screen w-full flex-col bg-background text-foreground">
      {header}

      <div className="flex min-h-0 flex-1">
        <AppSidebar navigation={navigation} />

        <SidebarInset className="min-h-0 bg-background">
          <Suspense>
            <main className="flex flex-1 bg-background">{children}</main>
          </Suspense>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
