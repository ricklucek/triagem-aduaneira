"use client";

import Link from "next/link";
import { type LucideIcon } from "lucide-react";

import {
  useSidebar,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function NavOthers({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon?: LucideIcon;
  }[];
}) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu className="gap-2 px-3">
      {items.map((item) => (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton
            asChild
            tooltip={item.title}
            className="h-11 gap-3 rounded-lg px-3 font-medium text-sidebar-foreground/80 group-data-[collapsible=icon]:justify-center [&>svg]:size-[1.125rem]"
          >
            <Link
              href={item.url}
              aria-label={item.title}
              onNavigate={() => setOpenMobile(false)}
            >
              {item.icon && <item.icon />}
              <span className="group-data-[collapsible=icon]:hidden">
                {item.title}
              </span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
