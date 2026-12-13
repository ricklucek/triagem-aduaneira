"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
  ShieldCheck,
  History,
} from "lucide-react";
import { PageAction, PageActions } from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAuditEventOptions,
  useAuditEvents,
} from "@/lib/api/hooks/use-audit-api";
import type { AuditEvent, AuditEventFilters } from "@/lib/api/types/audit-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { EventList } from "./EventList";
import { EventDetails } from "./EventDetails";
import { Filters, activeFilters } from "./Filters";
import { PAGE_SIZE, queryFilters } from "./history-model";

export default function AuditHistoryPage() {
  const session = useAuthSession();
  return (
    <main className="@container min-h-full w-full min-w-0 bg-muted/30">
      {session ? (
        <HistoryPanel
          key={session.user.id}
          admin={session.user.role === "admin"}
        />
      ) : (
        <p role="status" className="p-6 text-sm text-muted-foreground">
          Validando acesso…
        </p>
      )}
    </main>
  );
}

function HistoryPanel({ admin }: { admin: boolean }) {
  const options = useAuditEventOptions();
  const [filters, setFilters] = useState<AuditEventFilters>({});
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<AuditEvent | null>(null);
  const [revision, refresh] = useState(0);
  const chips = activeFilters(filters, options.data);
  function apply(next: AuditEventFilters) {
    setFilters({ ...next, offset: 0 });
    setSearch(next.q ?? "");
    setShowFilters(false);
  }
  return (
    <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
          Histórico
        </h1>
        <div className="flex items-center gap-4">
          {admin && (
            <span className="hidden items-center gap-1.5 text-sm text-muted-foreground @xl:inline-flex">
              <ShieldCheck className="size-4" />
              Visão administrativa
            </span>
          )}
          <PageActions label="Ações do histórico">
            <PageAction onClick={() => refresh((v) => v + 1)}>
              <RefreshCw /> Atualizar
            </PageAction>
          </PageActions>
        </div>
      </div>
      <section
        aria-label="Atividade da plataforma"
        className="min-w-0 rounded-2xl border bg-card shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-2 p-4 @lg:gap-3 @lg:px-5">
          <form
            role="search"
            className="relative mr-auto flex min-w-0 flex-1 basis-52 max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              apply({ ...filters, q: search.trim() || undefined });
            }}
          >
            <Input
              type="search"
              placeholder="Buscar eventos"
              title="Buscar ação, cliente ou autor"
              aria-label="Buscar ação, cliente ou autor"
              maxLength={255}
              className="h-10 bg-background pr-11"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button
              type="submit"
              aria-label="Buscar no histórico"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1 right-1 text-muted-foreground"
            >
              <Search />
            </Button>
          </form>
          <Button
            variant="outline"
            className="h-10 rounded-xl"
            onClick={() => setShowFilters(true)}
          >
            <SlidersHorizontal />
            Filtros
          </Button>
          {!!chips.length && (
            <div className="flex w-full flex-wrap items-center gap-2 pt-1">
              {chips.map(([key, label]) => (
                <button
                  key={key}
                  aria-label={"Remover " + label}
                  className="inline-flex max-w-full items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5 text-xs font-medium hover:text-action"
                  onClick={() => apply({ ...filters, [key]: undefined })}
                >
                  <span className="truncate">{label}</span>
                  <X className="size-3.5 shrink-0" />
                </button>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="text-action"
                onClick={() => apply({})}
              >
                Limpar filtros
              </Button>
            </div>
          )}
        </div>
        <Results
          key={JSON.stringify([filters, revision])}
          filters={filters}
          open={setSelected}
          go={(offset) => {
            setFilters({ ...filters, offset });
            window.scrollTo({ top: 0 });
          }}
        />
      </section>
      {showFilters && (
        <Filters
          initial={{ ...filters, q: search.trim() || undefined }}
          options={options}
          apply={apply}
          close={() => setShowFilters(false)}
        />
      )}
      {selected && (
        <EventDetails
          key={selected.id}
          event={selected}
          admin={admin}
          close={() => setSelected(null)}
          onReverted={(event) => {
            setSelected(event);
            refresh((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function Results({
  filters,
  open,
  go,
}: {
  filters: AuditEventFilters;
  open: (event: AuditEvent) => void;
  go: (offset: number) => void;
}) {
  const offset = filters.offset ?? 0;
  const { data, error, isLoading, mutate } = useAuditEvents({
    ...queryFilters(filters),
    offset,
    limit: PAGE_SIZE,
  });
  if (error)
    return (
      <div
        role="alert"
        className="grid justify-items-center gap-3 border-t p-8 text-center text-sm"
      >
        Não foi possível carregar o histórico.
        <Button variant="outline" onClick={() => void mutate()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (isLoading || !data)
    return (
      <div role="status" className="grid gap-4 border-t p-5">
        <span className="sr-only">Carregando histórico…</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <Skeleton key={n} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  return (
    <>
      <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm @lg:px-5">
        <h2 className="font-semibold">Atividades</h2>
        <span role="status" className="text-muted-foreground">
          {data.total.toLocaleString("pt-BR")}{" "}
          {data.total === 1 ? "evento" : "eventos"}
        </span>
      </div>
      {data.items.length ? (
        <EventList items={data.items} onOpen={open} />
      ) : (
        <div className="grid justify-items-center gap-3 border-t px-4 py-14 text-center text-sm text-muted-foreground">
          <History className="size-7" />
          Nenhum evento encontrado.
        </div>
      )}
      {(data.total > PAGE_SIZE || offset > 0) && (
        <nav
          aria-label="Páginas do histórico"
          className="flex flex-wrap items-center justify-between gap-2 border-t p-4 text-sm @lg:px-5"
        >
          <span className="text-muted-foreground">
            Página {1 + offset / PAGE_SIZE} de{" "}
            {Math.max(1, Math.ceil(data.total / PAGE_SIZE))}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              aria-label="Página anterior"
              disabled={!offset}
              onClick={() => go(Math.max(0, offset - PAGE_SIZE))}
            >
              <ChevronLeft />
              <span className="hidden @md:block">Anterior</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label="Próxima página"
              disabled={offset + PAGE_SIZE >= data.total}
              onClick={() => go(offset + PAGE_SIZE)}
            >
              <span className="hidden @md:block">Próxima</span>
              <ChevronRight />
            </Button>
          </div>
        </nav>
      )}
    </>
  );
}
