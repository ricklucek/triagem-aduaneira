"use client";

import { ChevronsUpDown, FileCode2, FileText } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const tools = [
  {
    key: "scope",
    label: "Escopos",
    description: "Despachos e cadastros",
    href: "/scope/list",
    reference: "/scope",
    icon: FileText,
  },
  {
    key: "nfe",
    label: "Emissão NF-e",
    description: "DUIMP e XML fiscal",
    href: "/nfe/processes",
    reference: "/nfe",
    icon: FileCode2,
  },
];

export function NavTool() {
  const { isMobile } = useSidebar();
  const pathname = usePathname();

  const active =
    tools.find((tool) => pathname.startsWith(tool.reference)) ?? tools[0];
  const Icon = active.icon;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={`Selecionar ferramenta: ${active.label}`}
              className="cursor-pointer border border-sidebar-border bg-white/5 group-data-[collapsible=icon]:justify-center"
            >
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center text-sidebar-foreground group-data-[collapsible=icon]:size-4">
                  <Icon className="size-5" />
                </div>
                <div className="flex flex-col text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="font-semibold text-sidebar-foreground">
                    {active.label}
                  </span>
                  <span className="text-xs text-sidebar-foreground/65">
                    {active.description}
                  </span>
                </div>
              </div>
              <ChevronsUpDown className="ml-auto text-sidebar-foreground group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-72 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="start"
            sideOffset={4}
          >
            <DropdownMenuLabel>Selecionar ferramenta</DropdownMenuLabel>
            <DropdownMenuGroup>
              {tools.map((tool) => {
                const ToolIcon = tool.icon;
                return (
                  <DropdownMenuItem key={tool.key} asChild>
                    <Link href={tool.href} className="flex items-center gap-3">
                      <ToolIcon className="size-4" />
                      <div className="flex flex-col leading-tight">
                        <span>{tool.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {tool.description}
                        </span>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
