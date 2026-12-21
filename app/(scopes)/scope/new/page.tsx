"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  FileText,
  MoreHorizontal,
  Plus,
  ArrowRight,
  Files,
  Search,
  SquarePen,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageActions, PageAction } from "@/components/ui/page-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizeText } from "@/lib/normalize";
import { toast } from "@/components/ui/toast";
import { canManageScopes } from "@/lib/auth/scope-access";
import { useAuthSession } from "@/lib/auth/session-storage";
import { PageLoading } from "@/components/scope/PageLoading";
import { useClient } from "@/lib/api/hooks/use-clients-api";
import { useScopeTemplates } from "@/lib/api/hooks/use-scope-api";
import { clientsApi } from "@/lib/api/services/clients";
import { scopeApi } from "@/lib/api/services/scopes";
import { AxiosError } from "@/lib/vendor/axios";
import { formatCNPJ } from "@/utils/format";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(
    new Date(value),
  );
}

export default function NewScopePage() {
  const session = useAuthSession();
  if (!session) return <PageLoading label="Carregando perfil…" />;
  if (!canManageScopes(session.user.role))
    return (
      <p role="alert" className="p-6">
        Somente os perfis Comercial e Administrador podem criar escopos.
      </p>
    );
  return <NewScopeForm />;
}

function NewScopeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientId = searchParams.get("clientId")?.trim() || null;
  const {
    data: templates = [],
    isLoading,
    error,
    mutate,
  } = useScopeTemplates();
  const [query, setQuery] = useState("");
  const search = normalizeText(query);
  const matches = templates.filter((template) =>
    normalizeText([template.name, template.description].join(" ")).includes(
      search,
    ),
  );
  const {
    data: client,
    error: clientError,
    isLoading: isLoadingClient,
  } = useClient(clientId);
  const [creating, setCreating] = useState<string | null>(null);
  const [conflictScopeId, setConflictScopeId] = useState<string | null>(null);
  const existingScopeId = conflictScopeId ?? client?.scope_id ?? null;
  const canCreate =
    !creating &&
    (!clientId ||
      Boolean(
        client &&
        client.id === clientId &&
        !isLoadingClient &&
        !clientError &&
        !existingScopeId,
      ));

  async function createScope(templateId?: string) {
    if (!canCreate) return;
    setCreating(templateId ?? "blank");

    try {
      const { id } = await scopeApi.createScope(
        {},
        {
          clientId: clientId ?? undefined,
          templateId,
        },
      );
      router.push(`/scope/${id}?step=SOBRE_EMPRESA`);
    } catch (error) {
      setCreating(null);
      if (error instanceof AxiosError && error.status === 409 && clientId) {
        try {
          const refreshedClient = await clientsApi.getClient(clientId);
          if (refreshedClient.scope_id) {
            setConflictScopeId(refreshedClient.scope_id);
            return;
          }
        } catch {
          // Mantém a mensagem original do conflito se a atualização falhar.
        }
      }

      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível criar o escopo.",
      );
    }
  }

  async function deleteTemplate(templateId: string) {
    try {
      await scopeApi.deleteScopeTemplate(templateId);
      toast.success("Template excluído com sucesso.");
      await mutate();
    } catch {
      toast.error("Não foi possível excluir o template.");
    }
  }

  async function createBlankScopeTemplate() {
    setCreating("template");
    try {
      const { id } = await scopeApi.createScopeTemplate();
      router.push(`/scope/templates/${id}?step=CONFIGURACAO_TEMPLATE`);
    } catch {
      setCreating(null);
      toast.error("Não foi possível criar o template.");
    }
  }

  return (
    <div className="@container min-w-0 w-full bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] grid-cols-1 gap-5 p-4 @lg:p-6 @5xl:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
              Novo escopo
            </h1>
            <p className="text-sm text-muted-foreground">
              Comece em branco ou use um template da equipe.
            </p>
          </div>
          <PageActions label="Ações de templates">
            <PageAction
              primary
              disabled={!!creating}
              onClick={createBlankScopeTemplate}
            >
              <Plus />{" "}
              {creating === "template" ? "Criando..." : "Novo template"}
            </PageAction>
          </PageActions>
        </div>

        {clientId ? (
          <Card className="rounded-2xl border-0 p-5 shadow-none">
            <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Building2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Cliente selecionado
                  </p>
                  {isLoadingClient ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Carregando cliente...
                    </p>
                  ) : clientError || !client ? (
                    <p className="mt-1 text-sm text-destructive">
                      Não foi possível carregar o cliente. Volte à lista e tente
                      novamente.
                    </p>
                  ) : (
                    <>
                      <p className="mt-1 wrap-anywhere font-semibold">
                        {client.razao_social}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatCNPJ(client.cnpj)}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {existingScopeId ? (
                <div className="flex flex-col items-start gap-2 @2xl:items-end">
                  <p className="text-sm text-muted-foreground">
                    Este cliente já possui um escopo.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(`/scope/view/${existingScopeId}`)
                    }
                  >
                    Abrir escopo existente
                  </Button>
                </div>
              ) : null}
            </div>
          </Card>
        ) : null}

        <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 @lg:p-6 @2xl:flex-row @2xl:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-casco-red/10 text-primary">
            <FileText className="size-6" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-semibold">Escopo em branco</h2>
            <p className="text-sm text-muted-foreground">
              {clientId
                ? "Os dados do cliente selecionado já vêm preenchidos."
                : "Preencha os dados da empresa, as operações e os serviços."}
            </p>
          </div>
          <Button
            className="rounded-lg"
            disabled={!canCreate}
            onClick={() => createScope()}
          >
            {creating === "blank" ? "Criando..." : "Criar escopo em branco"}{" "}
            <ArrowRight />
          </Button>
        </section>

        <section className="min-w-0 rounded-2xl bg-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5 @lg:px-6">
            <h2 className="flex items-center gap-2.5 font-semibold">
              <Files className="size-5 text-primary" /> Templates de escopo
              {!isLoading && !error && (
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {matches.length}
                </span>
              )}
            </h2>
            <div className="relative w-full @2xl:w-72">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Buscar template"
                placeholder="Buscar template"
                className="rounded-lg pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          {isLoading ? (
            <div role="status" className="grid gap-4 p-5">
              <span className="sr-only">Carregando templates...</span>
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : error ? (
            <div
              className="flex flex-wrap items-center gap-3 p-5 text-sm"
              role="alert"
            >
              Não foi possível carregar os templates.
              <Button variant="outline" size="sm" onClick={() => void mutate()}>
                Tentar novamente
              </Button>
            </div>
          ) : !matches.length ? (
            <p
              role="status"
              className="p-6 text-center text-sm text-muted-foreground"
            >
              {templates.length
                ? "Nenhum template encontrado para esta busca."
                : "Nenhum template cadastrado ainda."}
            </p>
          ) : (
            <ul className="divide-y">
              {matches.map((template) => (
                <li
                  key={template.id}
                  className="flex min-w-0 flex-col gap-4 p-5 @lg:px-6 @2xl:flex-row @2xl:items-center @2xl:justify-between"
                >
                  <div className="min-w-0 space-y-1 wrap-anywhere">
                    <h3 className="font-medium">{template.name}</h3>
                    {template.description && (
                      <p className="text-sm text-muted-foreground">
                        {template.description}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Criado em {formatDate(template.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="outline"
                      className="rounded-lg bg-card"
                      disabled={!canCreate}
                      onClick={() => createScope(template.id)}
                    >
                      {creating === template.id
                        ? "Criando..."
                        : "Usar template"}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={!!creating}
                          aria-label={`Ações do template ${template.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            router.push(
                              `/scope/templates/${template.id}?step=CONFIGURACAO_TEMPLATE`,
                            )
                          }
                        >
                          <SquarePen /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => deleteTemplate(template.id)}
                        >
                          <Trash2 className="size-4" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog
        open={Boolean(conflictScopeId)}
        onOpenChange={(open) => {
          if (!open) setConflictScopeId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cliente já possui escopo</DialogTitle>
            <DialogDescription>
              Outro escopo foi associado a este cliente antes da conclusão desta
              criação. Nenhum novo registro foi criado.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConflictScopeId(null)}
            >
              Fechar
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (conflictScopeId)
                  router.push(`/scope/view/${conflictScopeId}`);
              }}
            >
              Abrir escopo existente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
