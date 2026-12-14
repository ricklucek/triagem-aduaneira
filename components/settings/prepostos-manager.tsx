"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  BadgeDollarSign,
  Ellipsis,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UsersRound,
  UserRound,
  X,
} from "lucide-react";
import { PrepostoEditor, type EditorTab } from "./preposto-editor";
import { CredentialsSheet } from "./preposto-credentials";
import { ConfirmRemoval, Status } from "./preposto-catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PageAction,
  PageActions,
  ActionDivider,
} from "@/components/ui/page-actions";
import { toast } from "@/components/ui/toast";
import { PageLoading } from "@/components/scope/PageLoading";
import { normalize } from "@/components/scope/directory/model";
import { prepostosApi } from "@/lib/api/services/prepostos";
import type {
  PrepostoAdmin,
  PrepostoLocality,
} from "@/lib/api/types/preposto-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { cn } from "@/lib/utils";

type Panel =
  | {
      type: "edit";
      item: PrepostoAdmin | null;
      tab: EditorTab;
      localityId?: string;
    }
  | { type: "remove"; item: PrepostoAdmin }
  | { type: "credentials" };
const defaultFilters = { term: "", uf: "", operation: "", status: "" };
const selectClass =
  "h-10 min-w-0 max-w-full truncate rounded-lg border bg-background px-3 text-sm";
const localityLabel = (loc: PrepostoLocality) =>
  [loc.cidade, loc.uf].filter(Boolean).join(" / ");

function filterCatalog(items: PrepostoAdmin[], filters: typeof defaultFilters) {
  const { uf, operation, status } = filters;
  const q = normalize(filters.term.trim());
  const matches = (...values: (string | null)[]) =>
    values.some((value) => value && normalize(value).includes(q));
  return items.flatMap((item) => {
    if (status && item.ativo !== (status === "active")) return [];
    const globalMatch =
      !q ||
      matches(item.nome, item.razao_social) ||
      item.contatos.some((c) =>
        matches(c.nome, c.email, c.telefone, c.whatsapp),
      );
    // UF, operação e correspondências locais precisam pertencer ao mesmo atendimento.
    const locations = item.localidades.filter((l) => {
      if (uf && l.uf?.toUpperCase() !== uf) return false;
      if (operation === "IMPORTACAO" && !l.atende_importacao) return false;
      if (operation === "EXPORTACAO" && !l.atende_exportacao) return false;
      return (
        globalMatch ||
        matches(l.cidade, l.uf, l.descricao_local, l.tipo_local) ||
        l.tarifas.some(
          (t) =>
            (!operation || operation === t.operacao) &&
            matches(t.codigo, t.tipo, t.condicao, t.valor_descricao),
        ) ||
        item.credenciados.some(
          (c) =>
            c.localidade_ids.includes(l.id) && matches(c.nome, c.registro_rfb),
        )
      );
    });
    if (!locations.length && (uf || operation || !globalMatch)) return [];
    const ids = new Set(locations.map((l) => l.id));
    const credentials = item.credenciados.filter((c) =>
      c.localidade_ids.some((id) => ids.has(id)),
    );
    const tariffs = locations.flatMap((l) =>
      l.tarifas.filter((t) => !operation || t.operacao === operation),
    );
    return [{ item, locations, credentials, tariffs }];
  });
}

export function PrepostosManager({ action }: { action?: string }) {
  const session = useAuthSession();
  if (!session) return <PageLoading list label="Validando acesso…" />;
  if (session.user.role !== "admin")
    return <p className="p-6 text-sm">Acesso restrito ao administrador.</p>;
  return <Directory key={session.user.id + ":" + action} action={action} />;
}

function Directory({ action }: { action?: string }) {
  const [filters, setFilters] = useState(defaultFilters);
  const [panel, setPanel] = useState<Panel | null>(
    action === "new"
      ? { type: "edit", item: null, tab: "general" }
      : action === "credentials"
        ? { type: "credentials" }
        : null,
  );
  const { data, isLoading, error, mutate } = useSWR("settings:prepostos", () =>
    prepostosApi.list(),
  );
  const close = () => setPanel(null);
  if (error && !data)
    return (
      <div
        role="alert"
        className="grid w-full self-start justify-items-center gap-3 p-8 text-sm"
      >
        Não foi possível carregar os prepostos.
        <Button variant="outline" onClick={mutate}>
          Tentar novamente
        </Button>
      </div>
    );
  if (!data) return <PageLoading list label="Carregando prepostos…" />;
  const states = [
    ...new Set(
      data.items.flatMap((i) =>
        i.localidades.flatMap((l) => (l.uf ? [l.uf.toUpperCase()] : [])),
      ),
    ),
  ].sort();
  if (filters.uf && !states.includes(filters.uf)) states.push(filters.uf);
  const rows = filterCatalog(data.items, filters);
  const totals = [
    {
      label: "Prepostos",
      icon: UsersRound,
      value: rows.length,
      color: "bg-action/10 text-action",
    },
    {
      label: "Localidades",
      icon: MapPin,
      value: rows.reduce((n, r) => n + r.locations.length, 0),
      color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Tarifas",
      icon: BadgeDollarSign,
      value: rows.reduce((n, r) => n + r.tariffs.length, 0),
      color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    },
    {
      label: "Credenciados vinculados",
      icon: ShieldCheck,
      value: new Set(rows.flatMap((r) => r.credentials.map((c) => c.id))).size,
      color: "bg-muted text-muted-foreground",
    },
  ];
  function filter(key: keyof typeof filters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }
  return (
    <main className="@container min-h-full w-full min-w-0 bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
            Prepostos
          </h1>
          <PageActions label="Ações do catálogo" className="flex-wrap">
            <PageAction
              disabled={isLoading}
              onClick={() => setPanel({ type: "credentials" })}
            >
              <ShieldCheck />
              Credenciados
            </PageAction>
            <ActionDivider />
            <PageAction
              primary
              disabled={isLoading}
              onClick={() =>
                setPanel({ type: "edit", item: null, tab: "general" })
              }
            >
              <Plus />
              Novo preposto
            </PageAction>
          </PageActions>
        </header>
        <section
          aria-label="Totais da seleção"
          className="grid grid-cols-2 gap-3 @4xl:grid-cols-4"
        >
          {totals.map(({ label, icon: Icon, color, value }) => (
            <div
              key={label}
              className="flex min-h-28 flex-col justify-between gap-3 rounded-2xl border bg-card p-3 shadow-xs @lg:p-4"
            >
              <span className="flex items-center gap-2 text-sm font-medium wrap-anywhere text-muted-foreground">
                <span className={cn("rounded-lg p-1.5", color)}>
                  <Icon size={18} />
                </span>
                {label}
              </span>
              <strong className="font-heading text-3xl leading-none font-semibold tabular-nums">
                {value}
              </strong>
            </div>
          ))}
        </section>
        <section
          className="min-w-0 rounded-2xl border bg-card shadow-xs"
          aria-label="Catálogo de prepostos"
        >
          <div className="flex flex-wrap items-center gap-2 p-4 @lg:px-5">
            <div className="relative min-w-0 basis-full @4xl:min-w-48 @4xl:flex-1">
              <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
              <Input
                type="search"
                className="h-10 bg-background pl-9"
                aria-label="Buscar prepostos"
                placeholder="Nome, cidade, contato ou tarifa"
                title="Nome, cidade, contato, tarifa ou credenciado"
                aria-description="Busque por nome, cidade, contato, tarifa ou credenciado."
                value={filters.term}
                onChange={(e) => filter("term", e.target.value)}
              />
            </div>
            <select
              className={selectClass}
              aria-label="Filtrar por UF"
              value={filters.uf}
              onChange={(e) => filter("uf", e.target.value)}
            >
              <option value="">Todas as UFs</option>
              {states.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
            <select
              className={selectClass}
              aria-label="Filtrar por operação"
              value={filters.operation}
              onChange={(e) => filter("operation", e.target.value)}
            >
              <option value="">Todas as operações</option>
              <option value="IMPORTACAO">Importação</option>
              <option value="EXPORTACAO">Exportação</option>
            </select>
            <select
              className={selectClass}
              aria-label="Filtrar por status"
              value={filters.status}
              onChange={(e) => filter("status", e.target.value)}
            >
              <option value="">Todos os status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
            {Object.values(filters).some(Boolean) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters(defaultFilters)}
              >
                <X />
                Limpar filtros
              </Button>
            )}
            <Button
              aria-label="Atualizar catálogo"
              className="ml-auto"
              variant="ghost"
              size="icon"
              onClick={mutate}
              disabled={isLoading}
            >
              <RefreshCw className={isLoading ? "animate-spin" : ""} />
            </Button>
          </div>
          {error && (
            <p role="alert" className="px-5 pb-3 text-sm text-destructive">
              Falha ao atualizar os dados. Atualize o catálogo antes de
              continuar.
            </p>
          )}
          {!rows.length ? (
            <p
              className="border-t px-4 py-10 text-center text-sm text-muted-foreground"
              role="status"
            >
              {data.items.length
                ? "Nenhum preposto encontrado com estes filtros."
                : "Nenhum preposto cadastrado."}
            </p>
          ) : (
            <table className="block w-full text-left text-sm @5xl:table @5xl:table-fixed">
              <thead className="hidden border-y bg-muted/40 text-xs text-muted-foreground @5xl:table-header-group">
                <tr className="[&>th]:py-3 [&>th]:pr-3">
                  <th className="w-[23%] pl-5">Preposto</th>
                  <th className="w-[21%]">Contato principal</th>
                  <th>Atendimento</th>
                  <th className="w-20">Tarifas</th>
                  <th className="w-28">Credenciados</th>
                  <th className="w-24">Status</th>
                  <th aria-label="Ações" className="w-12" />
                </tr>
              </thead>
              <tbody className="block divide-y @5xl:table-row-group">
                {rows.map(({ item, locations, credentials, tariffs }) => {
                  const primary =
                    item.contatos.find((c) => c.principal) ?? item.contatos[0];
                  const disabled = isLoading || !!error;
                  const edit = (tab: EditorTab) =>
                    setPanel({
                      type: "edit",
                      item,
                      tab,
                      localityId: locations[0]?.id,
                    });
                  const operations = [
                    filters.operation !== "EXPORTACAO" &&
                      locations.some((l) => l.atende_importacao) &&
                      "Importação",
                    filters.operation !== "IMPORTACAO" &&
                      locations.some((l) => l.atende_exportacao) &&
                      "Exportação",
                  ].filter(Boolean);
                  return (
                    <tr
                      key={item.id}
                      className="relative grid grid-cols-2 items-center gap-3 p-4 @2xl:grid-cols-4 wrap-anywhere hover:bg-muted/25 max-@5xl:first:border-t @5xl:table-row @5xl:[&>td]:py-4 @5xl:[&>td]:pr-3"
                    >
                      <td className="col-span-2 pr-9 @2xl:pr-1 @5xl:pl-5">
                        <button
                          className="flex items-center gap-3 text-left hover:text-action"
                          aria-label={"Abrir " + item.nome}
                          disabled={disabled}
                          onClick={() => edit("general")}
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-action/10 text-action">
                            <UserRound size={18} />
                          </span>
                          <span className="min-w-0">
                            <strong className="font-semibold">
                              {item.nome}
                            </strong>
                            {item.razao_social &&
                              item.razao_social !== item.nome && (
                                <span className="block text-xs text-muted-foreground">
                                  {item.razao_social}
                                </span>
                              )}
                          </span>
                        </button>
                      </td>
                      <td className="col-span-2 @2xl:col-span-1">
                        <button
                          className="text-left hover:text-action"
                          aria-label={"Contatos de " + item.nome}
                          disabled={disabled}
                          onClick={() => edit("contacts")}
                        >
                          {primary?.nome || "Sem contato"}
                          <span className="block text-xs text-muted-foreground">
                            {primary?.email ||
                              primary?.telefone ||
                              primary?.whatsapp}
                          </span>
                        </button>
                      </td>
                      <td className="col-span-2 @2xl:col-span-1 @2xl:pr-8">
                        <button
                          className="text-left hover:text-action"
                          aria-label={"Atendimento de " + item.nome}
                          disabled={disabled}
                          onClick={() => edit("localities")}
                        >
                          {locations[0]
                            ? localityLabel(locations[0])
                            : "Sem localidade"}
                          {locations.length > 1 && (
                            <span className="ml-1 text-xs font-medium text-action">
                              +{locations.length - 1}
                            </span>
                          )}
                          <span className="block text-xs text-muted-foreground">
                            {operations.join(" · ")}
                          </span>
                        </button>
                      </td>
                      <td>
                        <button
                          className="rounded-lg bg-muted/60 px-2 py-1 text-xs font-medium hover:text-action"
                          disabled={disabled}
                          aria-label={"Tarifas de " + item.nome}
                          onClick={() => edit("localities")}
                        >
                          {tariffs.length}
                          <span className="@5xl:hidden">
                            {tariffs.length === 1 ? " tarifa" : " tarifas"}
                          </span>
                        </button>
                      </td>
                      <td>
                        <button
                          className="rounded-lg bg-muted/60 px-2 py-1 text-xs font-medium hover:text-action"
                          disabled={disabled}
                          aria-label={"Credenciados de " + item.nome}
                          onClick={() => edit("credentials")}
                        >
                          {credentials.length}
                          <span className="@5xl:hidden">
                            {credentials.length === 1
                              ? " credenciado"
                              : " credenciados"}
                          </span>
                        </button>
                      </td>
                      <td>
                        <Status active={item.ativo} />
                      </td>
                      <td className="absolute top-4 right-3 @5xl:static">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={disabled}
                              aria-label={"Ações de " + item.nome}
                            >
                              <Ellipsis />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-48 rounded-xl p-1.5"
                          >
                            <DropdownMenuItem onSelect={() => edit("general")}>
                              <Pencil />
                              Editar preposto
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => edit("localities")}
                            >
                              <MapPin />
                              Localidades e tarifas
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() =>
                                setPanel({ type: "remove", item })
                              }
                            >
                              <Trash2 />
                              Excluir preposto
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
      {panel?.type === "edit" && (
        <PrepostoEditor
          initial={panel.item}
          tab={panel.tab}
          localityId={panel.localityId}
          onClose={close}
          onChanged={mutate}
        />
      )}
      {panel?.type === "credentials" && (
        <CredentialsSheet onClose={close} onChanged={mutate} />
      )}
      {panel?.type === "remove" && (
        <ConfirmRemoval
          onClose={close}
          request={{
            action: "Excluir",
            name: panel.item.nome,
            description:
              "Os contatos, as localidades, as tarifas e os vínculos deste preposto com os escopos serão excluídos definitivamente. Para manter o histórico, inative o preposto em Dados gerais.",
            submit: async () => {
              await prepostosApi.remove(panel.item.id);
              toast.success("Preposto excluído.");
              await mutate();
            },
          }}
        />
      )}
    </main>
  );
}
