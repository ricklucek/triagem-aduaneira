"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, useEffect, useMemo } from "react";
import {
  ArrowDownWideNarrow,
  Bookmark,
  BookmarkPlus,
  Check,
  Columns3,
  Download,
  Ellipsis,
  FileText,
  Layers,
  ListChecks,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import useSWR from "swr";
import { PageLoading } from "@/components/scope/PageLoading";
import {
  PageActions,
  PageAction,
  ActionDivider,
} from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { canManageScopes } from "@/lib/auth/scope-access";
import { useAuthSession } from "@/lib/auth/session-storage";
import { http } from "@/lib/api/config/http";
import { API_ROUTES } from "@/lib/api/config/routes";
import type { AuthUser } from "@/lib/api/types/auth-api";
import BulkEdit from "@/components/scope/operations/BulkEdit";
import {
  MAX_SELECTION,
  exclusion,
  type BulkRow,
} from "@/components/scope/operations/bulk-update";
import { Indicators } from "./indicators";
import { PageSelection, Records } from "./records";
import { useDirectoryRows } from "./use-directory-rows";
import { pendingFilters, pendingPreset, type PendingKey } from "./pending";
import { PanelDrawer, type Panel } from "./panels";
import {
  areas,
  columns,
  availableCards,
  initialPreferences,
  initialLayout,
  payments,
  statuses,
  links,
  personal,
  localDay,
  monthsAgo,
  formatDay,
  results,
  optionsFor,
  toggleCard,
  type Layout,
  type Preferences,
  type Column,
  type Area,
  type Team,
  type Filters,
  type RecordRow,
} from "./model";

export default function Directory({ area }: { area: Area }) {
  const session = useAuthSession();
  const params = useSearchParams();
  if (!session) return <PageLoading list label="Carregando lista…" />;
  const user = session.user;
  const preset = pendingPreset(user.role, area, params.get("pendencia"));
  return (
    <LoadDirectory
      key={[area, user.id, user.role, preset].join(":")}
      user={user}
      area={area}
      preset={preset}
    />
  );
}
type Context = { area: Area; user: AuthUser; preset?: PendingKey };
function LoadDirectory({ area, user, preset }: Context) {
  const url = API_ROUTES.directory.list(area);
  const list = useDirectoryRows(area);
  const preferences = useSWR(
    url + "/preferences",
    async (key) =>
      (await http.get<Preferences | null>(key)).data ??
      initialPreferences(area, user.role === "admin"),
  );
  if (list.error || preferences.error)
    return (
      <div
        role="alert"
        className="grid w-full self-start justify-items-center gap-3 p-10 text-sm"
      >
        Não foi possível carregar{" "}
        {list.error ? "os registros" : "as preferências"}.
        <Button
          variant="outline"
          onClick={() => {
            void list.mutate();
            void preferences.mutate();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  if (!list.data || !preferences.data)
    return <PageLoading list label="Carregando lista…" />;
  return (
    <Workspace
      area={area}
      user={user}
      preset={preset}
      rows={list.data.items}
      initial={preferences.data}
      refresh={list.mutate}
    />
  );
}

function activeLabels(filters: Filters, rows: RecordRow[], today: string) {
  const list: Array<[keyof Filters, string]> = [];
  if (filters.status) list.push(["status", statuses[filters.status]]);
  if (filters.active)
    list.push([
      "active",
      filters.active === "yes" ? "Cadastro ativo" : "Cadastro inativo",
    ]);
  if (filters.payment)
    list.push(["payment", "Pagamento: " + payments[filters.payment]]);
  if (filters.link) list.push(["link", links[filters.link]]);
  if (filters.age)
    list.push([
      "age",
      "Sem atualização há " +
        filters.age +
        " meses · até " +
        formatDay(monthsAgo(today, +filters.age)),
    ]);
  if (filters.since) list.push(["since", "Desde " + formatDay(filters.since)]);
  if (filters.until) list.push(["until", "Até " + formatDay(filters.until)]);
  if (filters.mine?.length)
    list.push(["mine", filters.mine.map((k) => personal[k]).join(" + ")]);
  for (const k of ["manager", "services", "da", "ae"] as Team[]) {
    if (filters[k])
      list.push([
        k,
        columns[k] +
          ": " +
          (optionsFor(rows, k).find(([id]) => filters[k] === id)?.[1] ??
            "Indisponível"),
      ]);
  }
  return list;
}
type Snapshot = {
  layout: Layout;
  viewId: string;
  page: number;
  size: number;
  revision: number;
};
function returnState(key: string, revision: number): Snapshot | undefined {
  if (typeof window === "undefined") return;
  const state = window.history.state?.cascoList;
  if (state?.key === key && state.data?.revision === revision)
    return state.data;
}

function Workspace({
  user,
  area,
  preset,
  rows,
  initial,
  refresh,
}: Context & {
  rows: RecordRow[];
  initial: Preferences;
  refresh: () => Promise<void>;
}) {
  const admin = user.role === "admin",
    manage = canManageScopes(user.role),
    client = area === "clients";
  const key = [user.id, user.role, area, preset].join(":");
  const [previous] = useState(() => returnState(key, initial.revision));
  const [prefs, setPrefs] = useState(initial);
  const [layout, setLayout] = useState<Layout>(() => {
    if (previous) return previous.layout;
    if (!preset) return initialLayout(area, initial);
    return {
      columns: initial.columns,
      filters: pendingFilters[preset],
      sort: initial.columns.includes("date") ? "date" : "client",
      direction: "asc",
    };
  });
  const [viewId, setView] = useState(
    previous?.viewId ?? (preset ? "" : initial.defaultId),
  );
  const [panel, open] = useState<Panel | null>(null);
  const [page, setPage] = useState(previous?.page ?? 1);
  const [size, resize] = useState(previous?.size ?? 10);
  const [selected, select] = useState(new Set<string>());
  const [bulk, setBulk] = useState<BulkRow[] | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const today = localDay(new Date().toISOString());
  const { filters } = layout;
  const filtered = useMemo(
    () => results(rows, layout, today),
    [rows, layout, today],
  );
  const total = filtered.length,
    max = Math.max(1, Math.ceil(total / size)),
    current = Math.min(max, page);
  const offset = (current - 1) * size,
    items = filtered.slice(offset, offset + size);
  const chosen = filtered.filter((r) => selected.has(r.id));
  const bulkWarning =
    client || !chosen.length
      ? ""
      : chosen.length > MAX_SELECTION
        ? `Selecione até ${MAX_SELECTION} escopos para alterar em massa.`
        : chosen.every(exclusion)
          ? "Selecione ao menos um escopo publicado para alterar em massa."
          : "";
  const view = prefs.views.find((v) => v.id === viewId);
  const labels = activeLabels(filters, rows, today);
  const allowed = availableCards(area, admin);
  function change(next: Layout, id = "") {
    setLayout(next);
    setView(id);
    setPage(1);
    select(new Set());
  }
  function choose(id: string) {
    change(initialLayout(area, prefs, id), id);
  }
  function apply(filters: Filters) {
    change({ ...layout, filters });
  }
  function sort(sort: Column) {
    setLayout({
      ...layout,
      sort,
      direction:
        sort === layout.sort && layout.direction === "asc" ? "desc" : "asc",
    });
    setPage(1);
    setView("");
  }
  function pick(records: RecordRow[]) {
    const set = new Set(selected);
    const remove = records.every((r) => set.has(r.id));
    for (const row of records) {
      if (remove) set.delete(row.id);
      else set.add(row.id);
    }
    select(set);
  }
  async function save(value: Preferences) {
    const response = await http.put<Preferences>(
      API_ROUTES.directory.preferences(area),
      value,
    );
    const saved = response.data;
    setPrefs(saved);
    if (panel === "settings")
      change(initialLayout(area, saved), saved.defaultId);
    if (panel === "save") setView(saved.views[saved.views.length - 1].id);
    toast.success(panel === "save" ? "Visão salva." : "Preferências salvas.");
  }
  function remember(event: React.MouseEvent) {
    const target = event.target as Element;
    if (
      !target.closest("a[href]") &&
      (!target.closest("tbody tr") || target.closest("button,input,label"))
    )
      return;
    const data: Snapshot = {
      layout,
      viewId,
      page: current,
      size,
      revision: prefs.revision,
    };
    window.history.replaceState(
      { ...window.history.state, cascoList: { key, data } },
      "",
    );
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        panel ||
        document.querySelector('[role="dialog"], [role="menu"]') ||
        (event.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable]",
        )
      )
        return;
      event.preventDefault();
      search.current?.focus();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [panel]);
  const chip =
    "inline-flex max-w-full items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium";
  return (
    <div className="@container min-h-full w-full min-w-0 bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
            {areas[area]}
          </h1>
          <PageActions label={"Ações de " + areas[area]}>
            <PageAction disabled={!total} onClick={() => open("export")}>
              <Download />
              Exportar Excel
            </PageAction>
            {!client && manage && (
              <>
                <ActionDivider />
                <PageAction primary asChild>
                  <Link href="/scope/new">
                    <Plus />
                    Novo escopo
                  </Link>
                </PageAction>
              </>
            )}
          </PageActions>
        </div>
        <Indicators
          area={area}
          filters={filters}
          rows={rows}
          today={today}
          chosen={prefs.cards.filter((id) => allowed.includes(id))}
          onClick={(id) => apply(toggleCard(id, filters, area))}
        />
        <section
          className="min-w-0 rounded-2xl border bg-card shadow-xs"
          aria-label={"Lista de " + areas[area]}
        >
          <div className="flex items-center gap-3 p-4 @lg:px-5">
            <div className="relative mr-auto w-full max-w-md min-w-0">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input
                className="h-10 bg-background px-9"
                ref={search}
                type="search"
                maxLength={255}
                aria-label="Buscar por razão social, nome resumido ou CNPJ"
                placeholder="Buscar por cliente, nome resumido ou CNPJ"
                value={filters.q ?? ""}
                onChange={(e) => apply({ ...filters, q: e.target.value })}
              />
              {!filters.q && (
                <kbd className="pointer-events-none absolute top-2 right-3 hidden rounded border bg-muted/50 px-1.5 text-sm text-muted-foreground @2xl:block">
                  /
                </kbd>
              )}
            </div>
            <span
              aria-live="polite"
              className="hidden shrink-0 text-sm text-muted-foreground @2xl:block"
            >
              {total} {client ? "cliente" : "escopo"}
              {total !== 1 ? "s" : ""}
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="size-10"
                  title="Opções da tabela"
                  aria-label="Opções da tabela"
                >
                  <Ellipsis className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-60 rounded-xl p-1.5"
              >
                <DropdownMenuItem onSelect={() => open("filters")}>
                  <SlidersHorizontal />
                  Filtros
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => open("columns")}>
                  <Columns3 />
                  Colunas
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => open("save")}>
                  <BookmarkPlus />
                  Salvar visão
                </DropdownMenuItem>
                {!client && chosen.length > 0 && (
                  <DropdownMenuItem
                    disabled={!!bulkWarning}
                    onSelect={() => setBulk(chosen)}
                  >
                    <ListChecks /> Alterar em massa
                  </DropdownMenuItem>
                )}
                {!client && !chosen.length && (
                  <DropdownMenuItem asChild>
                    <Link href="/scope/bulk-edit">
                      <ListChecks />
                      Alteração em massa
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs uppercase text-muted-foreground">
                  Visões salvas
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => choose("")}>
                  <Layers />
                  Visão padrão
                </DropdownMenuItem>
                {prefs.views.map((v) => (
                  <DropdownMenuItem key={v.id} onSelect={() => choose(v.id)}>
                    {viewId === v.id ? <Check /> : <Bookmark />}
                    <span className="wrap-anywhere">{v.name}</span>
                    {v.id === prefs.defaultId && (
                      <Star aria-label="Visão inicial" className="ml-auto" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => open("settings")}>
                  <Settings2 />
                  Configurações
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {(view || labels.length > 0 || filters.q) && (
            <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
              {view && (
                <span className={chip}>
                  <Bookmark size={14} />
                  {view.name}
                </span>
              )}
              {labels.map(([k, label]) => (
                <button
                  key={k}
                  className={chip}
                  onClick={() => {
                    const next = { ...filters };
                    delete next[k];
                    apply(next);
                  }}
                >
                  {label}
                  <X size={14} />
                </button>
              ))}
              <button
                className="text-sm font-medium text-action"
                onClick={() => apply({})}
              >
                Limpar filtros
              </button>
            </div>
          )}
          {total > 0 && (
            <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 text-sm @3xl:hidden">
              <label className="flex items-center gap-2">
                <PageSelection items={items} selected={selected} pick={pick} />
                Página
              </label>
              <select
                className="ml-auto max-w-40 bg-card"
                aria-label="Ordenar por"
                value={layout.sort}
                onChange={(e) => sort(e.target.value as Column)}
              >
                {layout.columns.map((k) => (
                  <option key={k} value={k}>
                    {columns[k]}
                  </option>
                ))}
              </select>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={
                  "Inverter ordem " +
                  (layout.direction === "asc" ? "crescente" : "decrescente")
                }
                onClick={() => sort(layout.sort)}
              >
                <ArrowDownWideNarrow />
              </Button>
            </div>
          )}
          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 bg-action/5 px-4 py-2 text-sm">
              <strong>
                {chosen.length} selecionado{chosen.length > 1 ? "s" : ""}
              </strong>
              {chosen.length < total && (
                <button className="text-action" onClick={() => pick(filtered)}>
                  Selecionar todos ({total})
                </button>
              )}
              <PageActions className="ml-auto" label="Ações da seleção">
                {!client && (
                  <>
                    <PageAction
                      primary
                      disabled={!!bulkWarning}
                      onClick={() => setBulk(chosen)}
                    >
                      <ListChecks /> Alterar em massa
                    </PageAction>
                    <ActionDivider />
                  </>
                )}
                <PageAction onClick={() => open("export")}>
                  <Download /> Exportar
                </PageAction>
              </PageActions>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => select(new Set())}
                aria-label="Desmarcar todos"
              >
                <X />
              </Button>
              {bulkWarning && (
                <span role="status" className="w-full text-xs">
                  {bulkWarning}
                </span>
              )}
            </div>
          )}
          {bulk && (
            <BulkEdit
              rows={bulk}
              onClose={(executed) => {
                setBulk(null);
                if (executed) {
                  select(new Set());
                  void refresh();
                }
              }}
            />
          )}
          {total ? (
            <div onClickCapture={remember}>
              <Records
                items={items}
                area={area}
                selected={selected}
                admin={admin}
                manage={manage}
                layout={layout}
                tight={prefs.compact}
                today={today}
                pick={pick}
                sort={sort}
                refresh={async () => {
                  select(new Set());
                  await refresh();
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 border-t px-4 py-12 text-center text-sm text-muted-foreground">
              <FileText />
              Nenhum registro encontrado.
              {(labels.length > 0 || filters.q) && (
                <Button variant="outline" onClick={() => apply({})}>
                  Mostrar todos
                </Button>
              )}
            </div>
          )}
          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
              <span className="tabular-nums">
                {offset + 1}–{offset + items.length} de {total}
              </span>
              <label className="flex items-center gap-2 text-muted-foreground">
                Por página
                <select
                  value={size}
                  className="rounded-md border bg-card p-1.5"
                  onChange={(e) => {
                    resize(+e.target.value);
                    setPage(1);
                  }}
                >
                  {[10, 20, 50, 100].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                >
                  Anterior
                </Button>
                <span>
                  {current} / {max}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current === max}
                  onClick={() => setPage(current + 1)}
                >
                  Próxima
                </Button>
              </div>
            </div>
          )}
        </section>
        {panel && (
          <PanelDrawer
            panel={panel}
            area={area}
            admin={admin}
            layout={layout}
            preferences={prefs}
            onSave={save}
            onLayout={change}
            rows={rows}
            filtered={filtered}
            selected={chosen}
            onDismiss={() => open(null)}
          />
        )}
      </div>
    </div>
  );
}
