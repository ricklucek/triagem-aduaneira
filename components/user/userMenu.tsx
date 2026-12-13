"use client";

import {
  BadgeCheck,
  ChevronUp,
  Headset,
  LogOut,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSidebar } from "@/components/ui/sidebar";
import { useCurrentUser } from "@/lib/api/hooks/use-auth";
import { getIniciais } from "@/utils/functions";
import { HomePreference } from "./home-preference";
import { clearAuthSession, useAuthSession } from "@/lib/auth/session-storage";

export default function UserMenu() {
  const { setOpenMobile } = useSidebar();
  const session = useAuthSession();
  const { data } = useCurrentUser();
  const user = data?.id === session?.user.id ? data : session?.user;

  function logout() {
    clearAuthSession();
    window.location.replace("/login");
  }

  return (
    <div className="px-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Menu da conta"
            title={user?.nome}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg p-2 text-left text-sm text-sidebar-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <Avatar className="size-8 border-white/15 bg-white/10">
              <AvatarFallback className="bg-transparent text-white">
                {user ? (
                  getIniciais(user.nome)
                ) : (
                  <UserRound className="size-4" />
                )}
              </AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <span className="truncate font-medium">{user?.nome}</span>
              <span className="truncate text-xs text-white/65">
                {user?.setor || user?.role}
              </span>
            </span>
            <ChevronUp className="size-4 shrink-0 text-white/60 group-data-[collapsible=icon]:hidden" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={8}
          collisionPadding={8}
          className="w-72 max-w-[calc(100vw-1rem)] rounded-xl p-2"
        >
          <DropdownMenuLabel className="grid">
            <span className="truncate">{user?.nome}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">
              {user?.email}
            </span>
          </DropdownMenuLabel>
          {user && <HomePreference key={user.id} user={user} />}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/scope/account" onNavigate={() => setOpenMobile(false)}>
              <BadgeCheck /> Minha conta
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              href="/scope/account#suporte"
              onNavigate={() => setOpenMobile(false)}
            >
              <Headset /> Suporte
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-primary focus:text-primary"
            onSelect={logout}
          >
            <LogOut /> Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
