"use client";

import { useEffect, useState } from "react";
import { House } from "lucide-react";
import type { AuthUser } from "@/lib/api/types/auth-api";
import {
  getBrowserHome,
  homePages,
  saveBrowserHome,
} from "@/lib/auth/home-page";
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";

export function useHomePreference(user: AuthUser) {
  const [selected, setSelected] = useState(() => getBrowserHome(user).id);

  useEffect(() => {
    function refresh() {
      setSelected(getBrowserHome(user).id);
    }
    window.addEventListener("casco:home-changed", refresh);
    return () => window.removeEventListener("casco:home-changed", refresh);
  }, [user]);

  function changeHome(id: string) {
    const saved = saveBrowserHome(user, id);
    window.dispatchEvent(new Event("casco:home-changed"));
    if (saved.id !== id) {
      toast.error("Não foi possível salvar a página inicial neste navegador.");
      return;
    }
    toast.success(`Página inicial neste navegador: ${saved.label}.`);
  }

  return { selected, changeHome, pages: homePages(user.role) };
}

export function HomePreference({ user }: { user: AuthUser }) {
  const { selected, changeHome, pages } = useHomePreference(user);
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="flex items-center gap-2">
        <House className="size-4" />
        Página inicial
        <span className="text-xs font-normal text-muted-foreground">
          Neste navegador
        </span>
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup
        aria-label="Página inicial"
        value={selected}
        onValueChange={changeHome}
      >
        {pages.map((page) => (
          <DropdownMenuRadioItem key={page.id} value={page.id}>
            {page.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}
