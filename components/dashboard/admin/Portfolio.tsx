"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminUserClients,
  useAdminUserScopes,
} from "@/lib/api/hooks/use-dashboards";
import {
  cnpj,
  matchesQuery,
  value,
  type RecordRow,
} from "@/components/scope/directory/model";
import type { useDirectoryRows } from "@/components/scope/directory/use-directory-rows";

type Props = {
  clients: boolean;
  directory: ReturnType<typeof useDirectoryRows>;
  groupBy: string;
  tagId?: string;
  person: { userId: string; userName: string };
};

const pageSize = 5;
export default function Portfolio({
  clients,
  directory,
  groupBy,
  tagId,
  person,
}: Props) {
  const [search, setSearch] = useState("");
  const [index, setIndex] = useState(0);
  const filters = { status: "published", groupBy, tagId };
  const scopes = useAdminUserScopes(clients ? "" : person.userId, filters);
  const accounts = useAdminUserClients(clients ? person.userId : "", filters);
  const result = clients ? accounts : scopes;

  // O endpoint de atribuições delimita a carteira. O diretório só completa
  // o nome resumido e os links para registros publicados visíveis.
  const published =
    directory.data?.items.filter((row) => row.status === "published") ?? [];
  const lookup = new Map(
    published.map((row) => [clients ? row.clientId : row.id, row]),
  );
  const rows: RecordRow[] = clients
    ? (accounts.data?.items ?? []).map((client) => ({
        id: client.id,
        clientId: client.id,
        scopeId: lookup.get(client.id)?.id,
        linked: true,
        client: client.razao_social,
        cnpj: client.cnpj,
        alias: client.nome_resumido,
        date: client.created_at ?? null,
      }))
    : (scopes.data?.items ?? []).map((scope) => {
        const match = lookup.get(scope.id);
        return {
          id: scope.id,
          clientId: scope.clientId,
          scopeId: scope.id,
          linked: !!scope.clientId,
          client: scope.clientName || match?.client || "",
          alias: match?.alias,
          cnpj: scope.clientCnpj || match?.cnpj,
          date: scope.createdAt,
        };
      });
  const filtered = rows.filter((row) => matchesQuery(row, search));
  const page = Math.min(
    index,
    Math.max(0, Math.ceil(filtered.length / pageSize) - 1),
  );
  const offset = page * pageSize;
  const batch = filtered.slice(offset, offset + pageSize);
  const loading = result.isLoading || directory.isLoading;
  const noun = clients ? "clientes" : "escopos";
  return (
    <section aria-label={"Carteira de " + person.userName} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 @4xl:px-5">
        <h4 className="text-sm font-semibold wrap-anywhere">
          {clients ? "Clientes" : "Escopos"} de {person.userName}
        </h4>
        <label className="relative w-full @5xl:max-w-80">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setIndex(0);
            }}
            aria-label="Buscar na carteira por cliente, nome resumido ou CNPJ"
            placeholder="Cliente, nome resumido ou CNPJ"
            className="rounded-lg pl-9"
          />
        </label>
      </div>
      {directory.error && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 bg-muted/50 px-4 py-2 text-xs"
          role="alert"
        >
          {clients
            ? "Links dos escopos indisponíveis."
            : "Nomes resumidos indisponíveis."}
          <Button
            size="sm"
            variant="outline"
            onClick={() => void directory.mutate()}
          >
            Recarregar diretório
          </Button>
        </div>
      )}
      {result.error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-3 p-6 text-sm"
        >
          Não foi possível carregar a carteira.
          <Button
            size="sm"
            variant="outline"
            onClick={() => void result.mutate()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : loading ? (
        <div role="status" className="grid gap-3 p-5">
          <span className="sr-only">Carregando carteira…</span>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : !batch.length ? (
        <p role="status" className="p-6 text-sm text-muted-foreground">
          Nenhum resultado nesta carteira.
        </p>
      ) : (
        <>
          <ul className="divide-y">
            {batch.map((row) => {
              const name = value(row, "client");
              const extra = clients ? row.scopeId : row.clientId;
              const main = clients
                ? "/scope/clients/" + row.id
                : "/scope/view/" + row.id;
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-muted/40 @4xl:px-5"
                >
                  <Link
                    href={main}
                    prefetch={false}
                    className="group grid min-w-0 flex-1 basis-52 gap-0.5 text-sm"
                  >
                    <span className="font-medium wrap-anywhere group-hover:text-action">
                      {name}
                    </span>
                    {row.alias && (
                      <span className="text-xs text-muted-foreground wrap-anywhere">
                        {row.alias}
                      </span>
                    )}
                    <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                      {row.cnpj && <span>{cnpj(row.cnpj)}</span>}
                      <span>Criado em {value(row, "date")}</span>
                    </span>
                  </Link>
                  {extra && (
                    <Link
                      prefetch={false}
                      href={
                        (clients ? "/scope/view/" : "/scope/clients/") + extra
                      }
                      aria-label={
                        (clients ? "Ver escopo de " : "Ver cliente ") + name
                      }
                      className="flex items-center gap-1 py-1.5 text-xs font-medium text-action hover:underline"
                    >
                      {clients ? "Ver escopo" : "Ver cliente"}
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground tabular-nums @4xl:px-5">
            <span aria-live="polite">
              {offset + 1}–{offset + batch.length} de {filtered.length}{" "}
              {filtered.length === 1 ? (clients ? "cliente" : "escopo") : noun}
            </span>
            {filtered.length > pageSize && (
              <div className="flex gap-1">
                <Button
                  aria-label="Página anterior da carteira"
                  size="icon-sm"
                  variant="outline"
                  disabled={page === 0}
                  onClick={() => setIndex(page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  aria-label="Próxima página da carteira"
                  size="icon-sm"
                  variant="outline"
                  disabled={offset + pageSize >= filtered.length}
                  onClick={() => setIndex(page + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
