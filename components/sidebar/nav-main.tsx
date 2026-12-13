"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Plus, type LucideIcon } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import {
  useSidebar,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

type MainItem = {
  title: string;
  url: string;
  icon?: LucideIcon;
};

type SettingsItem = {
  title: string;
  url: string;
  icon?: LucideIcon;
};

export function NavMain({
  items,
  settings,
  action,
}: {
  items: MainItem[];
  settings?: {
    title: string;
    icon?: LucideIcon;
    items: SettingsItem[];
  };
  action?: {
    title: string;
    url: string;
  };
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu className="gap-1.5 px-3">
      {items.map((item) => {
        const active =
          pathname === item.url ||
          pathname.startsWith(item.url + "/") ||
          (item.url === "/scope/list" &&
            (pathname.startsWith("/scope/view/") ||
              pathname === "/scope/bulk-edit"));
        return (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton
              asChild
              tooltip={item.title}
              isActive={active}
              className="h-11 gap-3 rounded-lg px-3 font-medium text-sidebar-foreground/80 data-[active=true]:bg-casco-red data-[active=true]:text-white data-[active=true]:font-semibold group-data-[collapsible=icon]:justify-center [&>svg]:size-[1.125rem]"
            >
              <Link
                href={item.url}
                aria-label={item.title}
                aria-current={
                  pathname === item.url
                    ? "page"
                    : active
                      ? "location"
                      : undefined
                }
                onNavigate={() => setOpenMobile(false)}
              >
                {item.icon && <item.icon />}
                <span className="group-data-[collapsible=icon]:hidden">
                  {item.title}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}

      {settings && (
        <Collapsible defaultOpen>
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton
                tooltip={settings.title}
                className="rounded-2xl px-4 font-semibold text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-2xl group-data-[collapsible=icon]:px-0"
              >
                {settings.icon && <settings.icon className="size-6 shrink-0" />}
                <span className="group-data-[collapsible=icon]:hidden">
                  {settings.title}
                </span>
                <ChevronDown className="ml-auto size-5 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180 group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </CollapsibleTrigger>

            <CollapsibleContent className="group-data-[collapsible=icon]:hidden">
              <SidebarMenuSub className="mt-2 gap-5 border-l border-sidebar-border">
                {settings.items.map((subItem) => (
                  <SidebarMenuSubItem key={subItem.title}>
                    <SidebarMenuSubButton
                      asChild
                      className="h-fit rounded-xl text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    >
                      <Link
                        href={subItem.url}
                        onNavigate={() => setOpenMobile(false)}
                      >
                        {subItem.title}
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      )}

      {action && (
        <SidebarMenuItem className="mt-4">
          <SidebarMenuButton
            asChild
            tooltip={action.title}
            isActive={pathname === action.url}
            className="h-10 justify-center rounded-lg border border-sidebar-border font-medium text-sidebar-foreground data-[active=true]:bg-casco-red data-[active=true]:text-white group-data-[collapsible=icon]:border-0"
          >
            <Link
              href={action.url}
              aria-label={action.title}
              onNavigate={() => setOpenMobile(false)}
            >
              <Plus />
              <span className="group-data-[collapsible=icon]:hidden">
                {action.title}
              </span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  );
}
