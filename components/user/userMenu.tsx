'use client';

import { BadgeCheck, ChevronDown, Headset, LogOut } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Button } from "../ui/button";
import { useCurrentUser } from "@/lib/api/hooks/use-auth";
import { getIniciais } from "@/utils/functions";
import Link from "next/link";
import { HomePreference } from "./home-preference";
import { clearAuthSession } from "@/lib/auth/session-storage";

const UserMenu = () => {

    const { data } = useCurrentUser();

    const handleLoggout = () => {
        clearAuthSession();

        window.location.replace("/login");
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    aria-label="Menu da conta"
                    size="lg"
                    variant="ghost"
                    className="cursor-pointer gap-2 px-1! data-[state=open]:bg-muted"
                >
                    <Avatar className="size-8 rounded-full">
                        <AvatarFallback className="bg-casco-red/10 font-semibold text-casco-red dark:bg-casco-red/25 dark:text-red-200">
                            {getIniciais(data?.nome ?? '')}
                        </AvatarFallback>
                    </Avatar>
                    <div className="hidden max-w-40 min-w-0 flex-col gap-0.5 text-left sm:flex">
                        <span className="truncate font-semibold text-foreground">
                            {data?.nome ?? ''}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">{data?.setor ?? ''}</span>
                    </div>
                    <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                side={'bottom'}
                align="end"
                sideOffset={4}
            >
                <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                        <Avatar className="h-8 w-8 rounded-lg">
                            <AvatarFallback className="rounded-lg">
                                {getIniciais(data?.nome ?? '')}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight text-popover-foreground">
                            <span className="truncate font-medium">{data?.nome}</span>
                            <span className="truncate text-xs">{data?.email}</span>
                        </div>
                    </div>
                </DropdownMenuLabel>
                {data && <HomePreference key={data.id} user={data} />}
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem>
                        <Link
                            href="/support"
                            className="flex w-full flex-row items-center gap-2"
                        >
                            <Headset />
                            Suporte
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem>
                        <Link
                            href="/user"
                            className="flex w-full flex-row items-center gap-2"
                        >
                            <BadgeCheck />
                            Minha Conta
                        </Link>
                    </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={handleLoggout}
                >
                    <LogOut />
                    Sair
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )

}

export default UserMenu;
