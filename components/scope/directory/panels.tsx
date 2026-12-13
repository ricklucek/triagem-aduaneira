import { useState, type ReactNode } from "react";
import { ChevronDown, PenLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import {
  areas,
  cards,
  availableCards,
  defaultCards,
  initialPreferences,
  columns,
  links,
  personal,
  payments,
  teamFields,
  optionsFor,
  statuses,
  exportFields,
  type Area,
  type Column,
  type RecordRow,
  type Filters,
  type Preferences,
  type Layout,
} from "./model";

export type Panel = "settings" | "columns" | "filters" | "save" | "export";
const titles = {
  settings: "Configurações",
  columns: "Colunas da tabela",
  filters: "Filtros",
  save: "Salvar visão",
  export: "Exportar Excel",
};
const caption = "grid gap-2 text-sm font-medium";
const check =
  "flex cursor-pointer items-center gap-2.5 text-sm py-1.5 has-disabled:cursor-not-allowed has-disabled:text-muted-foreground";

export function Choice({
  label,
  value,
  onChange,
  items,
  empty = "Todos",
  required = false,
}: {
  label: string;
  value?: string;
  onChange: (s: string) => void;
  items: string[][];
  empty?: string;
  required?: boolean;
}) {
  return (
    <label className={caption}>
      {label}
      <span className="relative block min-w-0">
        <select
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full min-w-0 appearance-none truncate rounded-lg border bg-background pl-3 pr-9 font-normal"
        >
          {!required && <option value="">{empty}</option>}
          {items.map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-3 size-4" />
      </span>
    </label>
  );
}
function toggle<T>(items: T[], id: T) {
  return items.includes(id) ? items.filter((i) => i !== id) : [...items, id];
}

type Props = {
  panel: Panel;
  area: Area;
  admin: boolean;
  preferences: Preferences;
  layout: Layout;
  rows: RecordRow[];
  filtered: RecordRow[];
  selected: RecordRow[];
  onDismiss: () => void;
  onLayout: (value: Layout) => void;
  onSave: (next: Preferences) => Promise<void>;
};
export function PanelDrawer({
  panel,
  area,
  admin,
  preferences,
  layout,
  rows,
  filtered,
  selected,
  onDismiss,
  onLayout,
  onSave,
}: Props) {
  const [prefs, set] = useState(preferences);
  const [filters, edit] = useState(layout.filters);
  const [cols, setCols] = useState(layout.columns);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState("");
  const [removing, setRemoving] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, message] = useState("");
  const [selectedOnly, selectOnly] = useState(!!selected.length);
  const [all, setAll] = useState(false);
  const client = area === "clients";
  function change(key: keyof Filters, value: string) {
    const next = { ...filters };
    if (!value) delete next[key];
    else Object.assign(next, { [key]: value });
    edit(next);
  }
  function select(
    key: Exclude<keyof Filters, "mine">,
    label: string,
    items: string[][],
    empty?: string,
  ) {
    return (
      <Choice
        key={key}
        label={label}
        value={filters[key]}
        items={items}
        onChange={(s) => change(key, s)}
        empty={empty}
      />
    );
  }
  const group = (label: string, children: ReactNode) => (
    <section className="grid gap-2">
      <h3 className="font-semibold">{label}</h3>
      {children}
    </section>
  );
  async function apply() {
    message("");
    if (panel === "filters") {
      if (filters.since && filters.until && filters.since > filters.until)
        return message(
          "A data inicial deve ser anterior à final ou igual a ela.",
        );
      onLayout({ ...layout, filters });
      onDismiss();
      return;
    }
    if (!prefs.cards.length) return message("Escolha pelo menos um indicador.");
    let next = prefs;
    if (panel === "save") {
      const viewName = name.trim();
      if (!viewName) return message("Informe um nome para a visão.");
      if (prefs.views.length >= 50)
        return message("Você já tem 50 visões. Exclua uma para continuar.");
      next = {
        ...prefs,
        views: [
          ...prefs.views,
          { ...layout, id: crypto.randomUUID(), name: viewName },
        ],
      };
    }
    if (panel === "columns") next = { ...prefs, columns: cols };
    const names = next.views.map((v) =>
      v.name.trim().toLocaleLowerCase("pt-BR"),
    );
    if (names.includes("") || new Set(names).size !== names.length)
      return message("Escolha nomes diferentes e preenchidos para as visões.");
    setBusy(true);
    try {
      if (panel === "export") {
        const { downloadReport } = await import("./report");
        await downloadReport(
          area,
          selectedOnly ? selected : filtered,
          all ? undefined : layout.columns,
        );
        toast.success("Planilha gerada.");
      } else {
        await onSave({
          ...next,
          views: next.views.map((v) => ({ ...v, name: v.name.trim() })),
        });
        if (panel === "columns")
          onLayout({
            ...layout,
            columns: cols,
            sort: cols.includes(layout.sort) ? layout.sort : "client",
            direction: cols.includes(layout.sort) ? layout.direction : "asc",
          });
      }
      onDismiss();
    } catch (err) {
      message(
        err instanceof Error && err.message.includes("outra aba")
          ? err.message
          : panel === "export"
            ? "Não foi possível gerar a planilha."
            : "Não foi possível salvar as preferências. Tente novamente.",
      );
      setBusy(false);
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) onDismiss();
      }}
    >
      <SheetContent
        className="w-full gap-0 sm:max-w-md"
        showCloseButton={!busy}
      >
        <SheetHeader className="border-b p-6">
          <SheetTitle>{titles[panel]}</SheetTitle>
          <SheetDescription>{areas[area]}</SheetDescription>
        </SheetHeader>
        <div className="grid min-h-0 gap-5 overflow-y-auto p-6">
          {panel === "filters" && (
            <>
              {client &&
                select("link", "Vínculo com escopo", Object.entries(links))}
              {client &&
                select(
                  "active",
                  "Cadastro",
                  Object.entries({ yes: "Ativo", no: "Inativo" }),
                )}
              {!client &&
                select(
                  "age",
                  "Sem atualização",
                  Object.entries({
                    "6": "Há 6 meses ou mais",
                    "12": "Há 12 meses ou mais",
                  }),
                  "Qualquer período",
                )}
              {select(
                "status",
                "Situação do escopo",
                Object.entries(statuses).filter(
                  ([key]) => admin || key !== "archived",
                ),
              )}
              {select(
                "payment",
                "Preferência de pagamento",
                Object.entries(payments),
              )}
              {area === "mine" &&
                group(
                  "Minha participação",
                  <div>
                    {(
                      Object.keys(personal) as Array<keyof typeof personal>
                    ).map((k) => (
                      <label className={check} key={k}>
                        <input
                          type="checkbox"
                          checked={filters.mine?.includes(k) ?? false}
                          onChange={() => {
                            const mine = toggle(filters.mine ?? [], k);
                            edit({
                              ...filters,
                              mine: mine.length ? mine : undefined,
                            });
                          }}
                        />
                        {personal[k]}
                      </label>
                    ))}
                  </div>,
                )}
              {teamFields.map((k) =>
                select(
                  k,
                  k === "manager" ? "Responsável comercial" : columns[k],
                  optionsFor(rows, k),
                ),
              )}
              {group(
                "Última atualização",
                <div className="grid grid-cols-2 gap-3">
                  {(["since", "until"] as const).map((k) => (
                    <label key={k} className={caption}>
                      {k === "since" ? "De" : "Até"}
                      <Input
                        type="date"
                        value={filters[k] ?? ""}
                        onChange={(e) => change(k, e.target.value)}
                      />
                    </label>
                  ))}
                </div>,
              )}
              <Button variant="outline" onClick={() => edit({ q: filters.q })}>
                Limpar filtros
              </Button>
            </>
          )}
          {panel === "columns" && (
            <>
              <p className="text-sm text-muted-foreground">
                Razão social, nome resumido e CNPJ ficam juntos na primeira
                coluna. As demais aparecem na ordem de seleção.
              </p>
              <div>
                {(Object.keys(columns) as Column[])
                  .filter((k) => client || k !== "active")
                  .map((k) => (
                    <label key={k} className={check}>
                      <input
                        type="checkbox"
                        disabled={k === "client"}
                        checked={cols.includes(k)}
                        onChange={() => setCols(toggle(cols, k))}
                      />
                      {columns[k]}
                    </label>
                  ))}
              </div>
              <Button
                variant="outline"
                onClick={() => setCols(initialPreferences(area, admin).columns)}
              >
                Restaurar padrão
              </Button>
            </>
          )}
          {panel === "save" && (
            <>
              <label className={caption}>
                Nome da visão
                <Input
                  autoFocus
                  maxLength={70}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Clientes com transferência"
                />
              </label>
              <p className="text-sm text-muted-foreground">
                A visão guarda a pesquisa, os filtros, as colunas e a ordenação.
                Os registros serão atualizados a cada consulta.
              </p>
            </>
          )}
          {panel === "settings" && (
            <>
              {group(
                "Indicadores",
                <div>
                  {availableCards(area, admin).map((id) => (
                    <label key={id} className={check}>
                      <input
                        type="checkbox"
                        checked={prefs.cards.includes(id)}
                        onChange={() =>
                          set({ ...prefs, cards: toggle(prefs.cards, id) })
                        }
                      />
                      {client && id === "total"
                        ? "Total de clientes"
                        : cards[id]}
                    </label>
                  ))}
                  {!client && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      O prazo considera meses de calendário. Os escopos sem
                      atualização há 12 meses também entram no grupo de 6 meses.
                    </p>
                  )}
                  <Button
                    variant="link"
                    className="mt-1 px-0"
                    onClick={() =>
                      set({ ...prefs, cards: defaultCards(area, admin) })
                    }
                  >
                    Restaurar indicadores
                  </Button>
                </div>,
              )}
              <label className={check}>
                <input
                  type="checkbox"
                  checked={prefs.compact}
                  onChange={() => set({ ...prefs, compact: !prefs.compact })}
                />
                Linhas compactas
              </label>
              <Choice
                label={"Visão ao abrir " + areas[area]}
                value={prefs.defaultId}
                items={prefs.views.map((v) => [v.id, v.name])}
                empty="Visão padrão · sem filtros"
                onChange={(defaultId) => set({ ...prefs, defaultId })}
              />
              {group(
                "Visões salvas",
                prefs.views.length ? (
                  <div className="divide-y">
                    {prefs.views.map((v) => (
                      <div className="py-2" key={v.id}>
                        <div className="flex items-center justify-between gap-2">
                          {editing === v.id ? (
                            <Input
                              aria-label="Novo nome da visão"
                              autoFocus
                              value={v.name}
                              maxLength={70}
                              onChange={(e) =>
                                set({
                                  ...prefs,
                                  views: prefs.views.map((item) =>
                                    item.id === v.id
                                      ? { ...item, name: e.target.value }
                                      : item,
                                  ),
                                })
                              }
                            />
                          ) : (
                            <span className="text-sm wrap-anywhere">
                              {v.name}
                            </span>
                          )}
                          <div className="flex">
                            <Button
                              aria-label={"Renomear visão: " + v.name}
                              title="Renomear visão"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                setEditing(editing === v.id ? "" : v.id)
                              }
                            >
                              <PenLine />
                            </Button>
                            <Button
                              aria-label={"Excluir visão: " + v.name}
                              title="Excluir visão"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setRemoving(v.id)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </div>
                        {removing === v.id && (
                          <div className="mt-2 flex flex-wrap items-center gap-1 text-sm">
                            Excluir esta visão?
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                set({
                                  ...prefs,
                                  views: prefs.views.filter(
                                    (x) => x.id !== v.id,
                                  ),
                                  defaultId:
                                    prefs.defaultId === v.id
                                      ? ""
                                      : prefs.defaultId,
                                });
                                setRemoving("");
                              }}
                            >
                              Excluir
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setRemoving("")}
                            >
                              Manter
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Use “Salvar visão” nas opções da tabela para guardar a
                    primeira consulta.
                  </p>
                ),
              )}
            </>
          )}
          {panel === "export" && (
            <>
              {group(
                "Registros",
                <div>
                  <label className={check}>
                    <input
                      type="radio"
                      name="range"
                      checked={!selectedOnly}
                      onChange={() => selectOnly(false)}
                    />
                    Todos os resultados ({filtered.length})
                  </label>
                  <label className={check}>
                    <input
                      type="radio"
                      name="range"
                      checked={selectedOnly}
                      disabled={!selected.length}
                      onChange={() => selectOnly(true)}
                    />
                    Somente selecionados ({selected.length})
                  </label>
                  <p className="mt-2 text-sm text-muted-foreground">
                    A exportação considera todas as páginas do resultado
                    filtrado.
                  </p>
                </div>,
              )}
              {group(
                "Campos da planilha",
                <div>
                  <label className={check}>
                    <input
                      type="radio"
                      name="fields"
                      checked={!all}
                      onChange={() => setAll(false)}
                    />
                    Colunas da tabela
                  </label>
                  <label className={check}>
                    <input
                      type="radio"
                      name="fields"
                      checked={all}
                      onChange={() => setAll(true)}
                    />
                    Todas as colunas disponíveis
                  </label>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {[
                      "Razão social",
                      "Nome resumido",
                      "CNPJ",
                      ...exportFields(
                        area,
                        all ? undefined : layout.columns,
                      ).map((k) => columns[k]),
                    ].join(" · ")}
                  </p>
                </div>,
              )}
            </>
          )}
        </div>
        <SheetFooter className="border-t p-5">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button disabled={busy} onClick={onDismiss} variant="outline">
              Cancelar
            </Button>
            <Button disabled={busy} onClick={apply}>
              {busy
                ? "Aguarde…"
                : panel === "export"
                  ? "Baixar Excel"
                  : panel === "filters"
                    ? "Aplicar filtros"
                    : "Salvar"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
