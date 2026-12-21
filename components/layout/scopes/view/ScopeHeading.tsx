"use client";

import Link from "next/link";
import { CompanyHeading } from "./CompanyHeading";
import {
  ArrowUpRight,
  Archive,
  CalendarClock,
  History,
  Pencil,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { canEditScope, canManageScopes } from "@/lib/auth/scope-access";
import { useAuthSession } from "@/lib/auth/session-storage";
import { useScopeVersions } from "@/lib/api/hooks/use-scope-api";
import type { ScopeDetailResponse } from "@/lib/api/types/scope-api";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";
import { PageAction, ActionDivider } from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { companyOf, scopeTime } from "./scope-display";

function Publications({
  record,
  people,
}: {
  record: ScopeDetailResponse;
  people: ScopeResponsible[];
}) {
  const [open, setOpen] = useState(false);
  const { data, error, isLoading, mutate } = useScopeVersions(
    open ? record.id : null,
  );
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          className="inline-flex items-center gap-1.5 rounded font-medium hover:text-action hover:underline"
          title="Histórico de publicações"
        >
          <History className="size-4" />
          {record.version ? "Versão " + record.version : "Publicações"}
        </button>
      </SheetTrigger>
      <SheetContent className="gap-0">
        <SheetHeader className="border-b p-6">
          <SheetTitle>Histórico de publicações</SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {companyOf(record).name}
          </SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-6 py-2 text-sm">
          {isLoading ? (
            <p className="py-4" role="status">
              Carregando publicações…
            </p>
          ) : error ? (
            <div className="grid gap-3 py-4" role="alert">
              Falha ao consultar as publicações.
              <Button variant="outline" onClick={() => void mutate()}>
                Tentar novamente
              </Button>
            </div>
          ) : !data?.length ? (
            <p className="py-4 text-muted-foreground">
              Nenhuma publicação registrada.
            </p>
          ) : (
            <ol className="divide-y">
              {data.map((v) => {
                const author =
                  people.find((p) => p.id === v.created_by_id)?.nome ??
                  (v.created_by_id === record.created_by?.id
                    ? record.created_by?.nome
                    : undefined);
                return (
                  <li
                    key={v.id ?? v.version_number}
                    className="grid gap-1 py-4"
                  >
                    <span className="font-semibold">
                      Versão {v.version_number}
                    </span>
                    <span className="text-muted-foreground">
                      {scopeTime(v.published_at ?? v.created_at)}
                    </span>
                    {author && <span className="wrap-anywhere">{author}</span>}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ScopeHeading({
  record,
  people,
  children,
}: {
  record: ScopeDetailResponse;
  people: ScopeResponsible[];
  children: React.ReactNode;
}) {
  const role = useAuthSession()?.user.role;
  const inactive = record.status === "archived";
  const editable = canEditScope(
    record.status,
    record.can_edit,
    canManageScopes(role),
  );
  return (
    <div className="min-w-0 space-y-5 pb-5">
      <CompanyHeading
        company={companyOf(record)}
        status={record.status}
        fallbackHref="/scope/list"
        actionsLabel="Ações do escopo"
        relatedLink={
          record.client_id && (
            <Link
              href={"/scope/clients/" + record.client_id}
              className="inline-flex items-center gap-1 font-medium text-action hover:underline print:hidden"
            >
              Ver cliente <ArrowUpRight className="size-4" />
            </Link>
          )
        }
      >
        {children}
        {editable && (
          <>
            <ActionDivider />
            <PageAction asChild primary>
              <Link
                href={"/scope/" + record.id + "?step=SOBRE_EMPRESA"}
                aria-label="Editar escopo"
              >
                <Pencil />
                Editar
              </Link>
            </PageAction>
          </>
        )}
      </CompanyHeading>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
        <Publications record={record} people={people} />
        <span className="inline-flex items-center gap-2">
          <CalendarClock className="size-4 shrink-0" />
          Atualizado em {scopeTime(record.updated_at || record.created_at)}
        </span>
        {record.created_by?.nome && (
          <span className="inline-flex min-w-0 items-center gap-2 wrap-anywhere">
            <UserRound className="size-4 shrink-0" />
            Criado por {record.created_by.nome}
          </span>
        )}
      </div>
      {inactive && (
        <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
          <Archive className="size-4 shrink-0" />
          Escopo inativo
          {record.archived_at ? " desde " + scopeTime(record.archived_at) : ""}.
          Disponível para consulta e download.
        </p>
      )}
    </div>
  );
}
