"use client";

import { WorkspaceLayout } from "@/components/sidebar/WorkspaceLayout";
import { nfeSidebarNavigation } from "@/components/sidebar/sidebar-navigation";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import type { ReactNode } from "react";

export default function NfeLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceLayout
      navigation={nfeSidebarNavigation}
      header={<DashboardHeader headerText="Emissão de NF-e" />}
    >
      <div className="min-w-0 flex-1 bg-muted/20">{children}</div>
    </WorkspaceLayout>
  );
}
