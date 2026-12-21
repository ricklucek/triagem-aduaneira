"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, Settings } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenuButton,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { canManageScopes } from "@/lib/auth/scope-access";
import { useAuthSession } from "@/lib/auth/session-storage";
import { NavMain } from "./nav-main";
import { NavOthers } from "./nav-others";
import UserMenu from "@/components/user/userMenu";
import type { SidebarNavigation } from "./sidebar-types";

export function AppSidebar({
  navigation,
  settings = false,
}: {
  navigation: SidebarNavigation;
  settings?: boolean;
}) {
  const { setOpenMobile } = useSidebar();
  const session = useAuthSession();

  return (
    <Sidebar
      collapsible="icon"
      className="z-30 border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <SidebarHeader className="shrink-0 gap-3 px-4 pt-7 pb-4 group-data-[collapsible=icon]:hidden">
        <Image
          src="/casco/logo-branco.png"
          width={246}
          height={51}
          alt="Grupo Casco"
          className="ml-2 h-auto w-[9.5rem]"
          unoptimized
        />
      </SidebarHeader>
      <SidebarContent className="gap-2 pt-2 group-data-[collapsible=icon]:overflow-y-auto group-data-[collapsible=icon]:pt-4">
        {settings && (
          <div className="px-3">
            <SidebarMenuButton
              asChild
              tooltip="Voltar para escopos"
              className="h-10 gap-3 px-3"
            >
              <Link
                href="/scope/list"
                aria-label="Voltar para escopos"
                onNavigate={() => setOpenMobile(false)}
              >
                <ChevronLeft />
                <span className="group-data-[collapsible=icon]:hidden">
                  Voltar para escopos
                </span>
              </Link>
            </SidebarMenuButton>
          </div>
        )}
        <nav aria-label={settings ? "Configurações" : "Principal"}>
          <SidebarGroupLabel className="mb-2 px-6 text-xs font-semibold tracking-wider uppercase text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
            {settings ? "Configurações" : "Principal"}
          </SidebarGroupLabel>
          <NavMain
            items={navigation.navMain}
            settings={navigation.settings}
            action={
              navigation.action?.url === "/scope/new" &&
              !canManageScopes(session?.user.role)
                ? undefined
                : navigation.action
            }
          />
        </nav>
      </SidebarContent>
      <SidebarFooter className="shrink-0 gap-1 border-t border-sidebar-border px-0 py-2">
        {!settings && session?.user.role === "admin" && (
          <NavOthers
            items={[
              {
                title: "Configurações",
                url: "/settings/general",
                icon: Settings,
              },
            ]}
          />
        )}
        <UserMenu />
      </SidebarFooter>
      <SidebarRail
        aria-label="Alternar menu lateral"
        title="Alternar menu lateral"
      />
    </Sidebar>
  );
}
