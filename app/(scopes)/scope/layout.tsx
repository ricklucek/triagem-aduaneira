"use client";

import { WorkspaceLayout } from "@/components/sidebar/WorkspaceLayout";
import { scopeSidebarNavigation } from "@/components/sidebar/sidebar-navigation";
import type { ReactNode } from "react";

export default function Layout({
  children,
  header,
}: {
  children: ReactNode;
  header: ReactNode;
}) {
  return (
    <WorkspaceLayout navigation={scopeSidebarNavigation} header={header}>
      {children}
    </WorkspaceLayout>
  );
}
