"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Search, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useAuthSession } from "@/lib/auth/session-storage";
import type { UserRole } from "@/lib/api/types/auth-api";
import { usersApi } from "@/lib/api/services/users";
import { useDirectoryRows } from "@/components/scope/directory/use-directory-rows";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogContent,
} from "@/components/ui/dialog";
import {
  directoryResults,
  shortcuts,
  userResults,
  type SearchItem,
} from "./search-results";

export function GlobalSearch() {
  const user = useAuthSession()?.user;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !event.altKey &&
        !event.repeat &&
        !document.querySelector(
          '[role="dialog"], [role="menu"], [role="alertdialog"]',
        )
      ) {
        event.preventDefault();
        setOpen(true);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Pesquisa global"
          aria-keyshortcuts="Control+k Meta+k"
          className="flex h-9 w-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:w-56 md:justify-start md:border md:bg-muted/40 md:px-3 lg:w-64 xl:w-80"
        >
          <Search className="size-4" />
          <span className="hidden md:inline">
            Pesquisar<span className="hidden xl:inline"> na plataforma</span>…
          </span>
          <kbd
            aria-hidden="true"
            className="ml-auto hidden rounded border bg-card px-1.5 py-0.5 font-sans text-xs md:block"
          >
            Ctrl K
          </kbd>
        </button>
      </DialogTrigger>
      <DialogContent className="top-[max(1rem,12dvh)] max-h-[82dvh] translate-y-0 grid-cols-1 gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Pesquisa global</DialogTitle>
        <DialogDescription className="sr-only">
          Digite o nome, o nome resumido ou o CNPJ. Use as setas para navegar e
          Enter para abrir.
        </DialogDescription>
        {user && (
          <SearchPanel
            key={user.id + ":" + user.role}
            role={user.role}
            close={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type Group = { label: string; items: SearchItem[] };
function SearchPanel({ role, close }: { role: UserRole; close: () => void }) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [active, setActive] = useState("");
  const [category, setCategory] = useState("");
  const query = input.trim();
  const searching = query.length >= 2;
  const admin = role === "admin";
  // Load each authorized directory once per search session, not once per keystroke.
  const [started, setStarted] = useState(false);
  const clients = useDirectoryRows(started ? "clients" : null);
  const scopes = useDirectoryRows(started ? "scopes" : null);
  const users = useSWR(started && admin ? "search:users" : null, () =>
    usersApi.listUsers({ include_inactive: true }),
  );
  const sources = [
    ["Clientes", clients],
    ["Escopos", scopes],
    ["Usuários", users],
  ] as const;
  const loading = searching && sources.some(([, source]) => source.isLoading);
  const failed = sources
    .filter(([, source]) => source.error)
    .map(([name]) => name);
  const groups: Group[] = [{ label: "Atalhos", items: shortcuts(role, query) }];
  if (searching) {
    groups.push(
      {
        label: "Clientes",
        items: directoryResults("clients", clients.data?.items ?? [], query),
      },
      {
        label: "Escopos",
        items: directoryResults("scopes", scopes.data?.items ?? [], query),
      },
    );
    if (admin)
      groups.push({
        label: "Usuários",
        items: userResults(users.data ?? [], query),
      });
  }
  const visible = groups
    .filter((g) => g.items.length && (!category || category === g.label))
    .map((g) => ({
      ...g,
      items: category || !searching ? g.items : g.items.slice(0, 4),
    }));
  const results = visible.flatMap((group) => group.items);
  const current = results.find((item) => item.url === active) ?? results[0];
  const optionId = (url: string) => listId + "-" + encodeURIComponent(url);
  function go(item: SearchItem) {
    close();
    router.push(item.url);
  }
  function move(direction: number) {
    const index =
      (results.indexOf(current) + direction + results.length) % results.length;
    const next = results[index];
    setActive(next.url);
    document
      .getElementById(optionId(next.url))
      ?.scrollIntoView({ block: "nearest" });
  }
  function reset() {
    setActive("");
    if (listRef.current) listRef.current.scrollTop = 0;
  }
  return (
    <div className="flex max-h-[82dvh] min-w-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b py-4 pr-12 pl-5">
        <Search className="size-5 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Pesquisar na plataforma"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={current ? optionId(current.url) : undefined}
          autoComplete="off"
          placeholder={
            admin
              ? "Clientes, escopos, usuários ou configurações…"
              : "Clientes, escopos ou atalhos…"
          }
          value={input}
          maxLength={160}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onChange={(e) => {
            const value = e.target.value;
            setInput(value);
            if (value.trim().length >= 2) setStarted(true);
            setCategory("");
            reset();
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === "Enter") {
              e.preventDefault();
              go(current);
            }
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              move(e.key === "ArrowUp" ? -1 : 1);
            }
          }}
        />
        {loading && (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        )}
      </div>
      {searching && groups.some((group) => group.items.length > 4) && (
        <div className="flex shrink-0 flex-wrap gap-1 border-b p-2 text-xs">
          {[
            "",
            ...groups.filter((g) => g.items.length).map((g) => g.label),
          ].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === category}
              className="rounded-md px-2 py-1.5 font-medium hover:bg-muted aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              onClick={() => {
                setCategory(name);
                reset();
                inputRef.current?.focus();
              }}
            >
              {name || "Todos"}
            </button>
          ))}
        </div>
      )}
      <div
        role="listbox"
        ref={listRef}
        id={listId}
        aria-label="Resultados da pesquisa"
        className="min-h-0 overflow-y-auto overscroll-contain p-2"
      >
        {visible.map((group) => (
          <div
            role="group"
            key={group.label}
            aria-label={group.label}
            className="mb-1"
          >
            <div className="px-3 pt-3 pb-1.5 text-xs font-semibold text-muted-foreground">
              {group.label}
            </div>
            {group.items.map((item) => (
              <div
                key={item.url}
                id={optionId(item.url)}
                role="option"
                aria-selected={item === current}
                onClick={() => go(item)}
                onMouseMove={() => setActive(item.url)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
                  item === current && "bg-muted",
                )}
              >
                <span className="rounded-lg border bg-card p-2">
                  <item.icon className="size-4 text-primary" />
                </span>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium wrap-anywhere">
                    {item.title}
                  </span>
                  {item.detail && (
                    <span className="text-xs wrap-anywhere text-muted-foreground">
                      {item.detail}
                      {item.document && (
                        <span className="block whitespace-nowrap tabular-nums sm:inline">
                          <span className="hidden sm:inline"> · </span>
                          {item.document}
                        </span>
                      )}
                    </span>
                  )}
                </div>
                {item === current && (
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div role="status" className="text-sm text-muted-foreground">
        {searching && failed.length > 0 && (
          <p className="px-5 pb-4">Falha ao consultar: {failed.join(", ")}.</p>
        )}
        {!results.length && (
          <p className="p-6 text-center">
            {!searching
              ? "Digite pelo menos dois caracteres."
              : loading
                ? "Pesquisando…"
                : "Nenhum resultado. Tente outro nome ou CNPJ."}
          </p>
        )}
      </div>
      <div
        aria-hidden
        className="hidden shrink-0 items-center gap-4 border-t bg-muted/30 px-5 py-3 text-xs text-muted-foreground sm:flex"
      >
        <span>↑ ↓ Navegar</span>
        <span>↵ Abrir</span>
        <span className="ml-auto">Esc Fechar</span>
      </div>
    </div>
  );
}
