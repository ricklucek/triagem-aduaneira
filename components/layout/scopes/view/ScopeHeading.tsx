"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Archive,
  Building2,
  CalendarClock,
  Check,
  Copy,
  History,
  Pencil,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useAuthSession } from "@/lib/auth/session-storage";
import { useScopeVersions } from "@/lib/api/hooks/use-scope-api";
import type { ScopeDetailResponse } from "@/lib/api/types/scope-api";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { statuses } from "@/components/scope/directory/model";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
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
  const router = useRouter();
  const role = useAuthSession()?.user.role;
  const [copied, setCopied] = useState(false);
  const company = companyOf(record);
  const inactive = record.status === "archived";
  const editable = !inactive && (role === "admin" || role === "comercial");
  async function copy() {
    try {
      await navigator.clipboard.writeText(company.document);
      setCopied(true);
      toast.success("CNPJ copiado.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(
        "Não foi possível copiar. Selecione o CNPJ e copie manualmente.",
      );
    }
  }
  return (
    <div className="min-w-0 space-y-5 pb-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-4 @3xl:grid-cols-[auto_minmax(0,1fr)_auto] @3xl:gap-x-4 print:block">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-ml-2 rounded-lg text-muted-foreground print:hidden"
          title="Voltar"
          aria-label="Voltar"
          onClick={() =>
            window.history.length > 1
              ? router.back()
              : router.push("/scope/list")
          }
        >
          <ArrowLeft className="size-[1.125rem]" />
        </Button>
        <div className="col-span-full row-start-2 flex min-w-0 items-start gap-4 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
          <div className="hidden shrink-0 rounded-2xl bg-casco-red/10 p-3.5 text-casco-red @lg:block dark:text-red-300">
            <Building2 className="size-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="font-heading text-xl font-bold tracking-tight wrap-anywhere @lg:text-2xl @6xl:text-[1.65rem]">
                {company.name}
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold",
                  inactive
                    ? "bg-muted text-muted-foreground"
                    : record.status === "published"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                )}
              >
                <span className="size-1.5 rounded-full bg-current" />
                {statuses[record.status]}
              </span>
            </div>
            {company.alias && (
              <p className="mt-1 text-sm font-medium wrap-anywhere text-muted-foreground @lg:text-base">
                {company.alias}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {company.document && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <span className="text-muted-foreground">CNPJ</span>{" "}
                  {company.document}
                  <Button
                    aria-label="Copiar CNPJ"
                    title="Copiar CNPJ"
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground print:hidden"
                    onClick={copy}
                  >
                    {copied ? <Check /> : <Copy />}
                  </Button>
                </span>
              )}
              {record.client_id && (
                <Link
                  href={"/scope/clients/" + record.client_id}
                  className="inline-flex items-center gap-1 font-medium text-action hover:underline print:hidden"
                >
                  Ver cliente <ArrowUpRight className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
        <div
          role="group"
          aria-label="Ações do escopo"
          className="col-start-2 row-start-1 inline-flex items-center justify-self-end rounded-xl border bg-card p-1 @3xl:col-start-3 print:hidden"
        >
          {children}
          {editable && (
            <>
              <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="rounded-lg text-casco-red hover:bg-casco-red/10 hover:text-casco-red dark:text-red-300 dark:hover:text-red-200"
              >
                <Link
                  href={"/scope/" + record.id + "?step=SOBRE_EMPRESA"}
                  aria-label="Editar escopo"
                >
                  <Pencil />
                  Editar
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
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
