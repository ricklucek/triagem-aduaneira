"use client";

import * as React from "react";
import Image from "next/image";
import { Bolt, ChevronLeft, LucideIcon } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenuButton,
  SidebarRail,
} from "@/components/ui/sidebar";

import { NavMain } from "./nav-main";
import { NavOthers } from "./nav-others";
import { NavTool } from "./nav-tool";

import { SidebarNavigation } from "./sidebar-types";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/lib/auth/session-storage";

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  navigation: SidebarNavigation;
  headerSlot?: "back-button" | "tool-navigation";
  footerItems?: {
    title: string;
    url: string;
    icon?: LucideIcon;
  }[];
};

export function AppSidebar({
  navigation,
  headerSlot = "tool-navigation",
  footerItems = [
    {
      title: "Configurações",
      url: "/settings/general",
      icon: Bolt,
    },
  ],
  ...props
}: AppSidebarProps) {
  const router = useRouter();
  const session = useAuthSession();

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-sidebar-border bg-sidebar pt-16 text-sidebar-foreground"
      {...props}
    >
      <SidebarHeader className="gap-4 border-b border-sidebar-border px-4 py-5 group-data-[collapsible=icon]:p-2">
        <Image
          src="/casco/logo-branco.png"
          width={246}
          height={51}
          alt="Grupo Casco"
          className="my-2 ml-2 h-auto w-40 group-data-[collapsible=icon]:hidden"
          unoptimized
        />
        {headerSlot == "tool-navigation" && <NavTool />}
        {headerSlot == "back-button" && (
          <SidebarMenuButton
            size="lg"
            className="cursor-pointer"
            onClick={() => router.back()}
          >
            <div className="flex items-center gap-2">
              <div className="text-sidebar-foreground size-8 rounded-full border flex items-center justify-center">
                <ChevronLeft className="size-5" />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="font-semibold text-sidebar-foreground">
                  Voltar
                </span>
              </div>
            </div>
          </SidebarMenuButton>
        )}
      </SidebarHeader>

      <SidebarContent>
        <div className="flex h-full flex-col justify-between">
          <div className="pt-3">
            <NavMain
              items={navigation.navMain}
              settings={navigation.settings}
              action={navigation.action}
            />
          </div>
        </div>
      </SidebarContent>

      {session?.user.role === "admin" && (
        <SidebarFooter className="border-t border-sidebar-border">
          <NavOthers items={footerItems} />
        </SidebarFooter>
      )}

      <SidebarRail />
    </Sidebar>
  );
}
