"use client";

import { WorkspaceLayout } from "@/components/sidebar/WorkspaceLayout";
import { settingsSidebarNavigation } from "@/components/sidebar/sidebar-navigation";
import type { ReactNode } from "react";

export default function Layout({
  children,
  header,
}: {
  children: ReactNode;
  header: ReactNode;
}) {
  return (
    <WorkspaceLayout
      navigation={settingsSidebarNavigation}
      header={header}
      settings
    >
      {children}
    </WorkspaceLayout>
  );
}
