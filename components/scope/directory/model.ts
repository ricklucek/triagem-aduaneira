export const areas = {
  scopes: "Escopos",
  mine: "Meus escopos",
  clients: "Clientes",
};
export type Area = keyof typeof areas;
export const columns = {
  client: "Cliente",
  active: "Cadastro",
  status: "Situação",
  manager: "Responsável",
  payment: "Pagamento",
  date: "Atualizado em",
  services: "Serviços",
  da: "Analista DA",
  ae: "Analista AE",
  version: "Versão",
};
export type Column = keyof typeof columns;
export const payments = {
  TRANSFERENCIA: "Transferência",
  BOLETO: "Boleto",
  PIX: "PIX",
  unknown: "Não informado",
};
export const statuses = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Inativo",
};
export const links = { linked: "Com escopo", missing: "Clientes sem escopo" };
export const personal = {
  created: "Criados por mim",
  assigned: "Como analista",
  responsible: "Como comercial",
};
export const cards = {
  total: "Total de escopos",
  published: "Publicados",
  draft: "Rascunhos",
  archived: "Inativos",
  six: "Sem atualização há 6 meses",
  year: "Sem atualização há 12 meses",
  ...links,
  ...personal,
};
export type Card = keyof typeof cards;
export type Team = "manager" | "services" | "da" | "ae";
export const teamFields: Team[] = ["manager", "services", "da", "ae"];
type Assignment = keyof typeof personal;
export type RecordRow = {
  id: string;
  scopeId?: string | null;
  canEdit?: boolean;
  clientId?: string | null;
  linked: boolean;
  active?: boolean;
  client: string;
  alias?: string | null;
  cnpj?: string | null;
  date: string | null;
  status?: keyof typeof statuses;
  payment?: keyof typeof payments | null;
  version?: number | null;
  mine?: Assignment[];
} & Partial<Record<Team, Record<string, string>>>;
export type Filters = {
  q?: string;
  status?: keyof typeof statuses;
  age?: "6" | "12";
  link?: keyof typeof links;
  payment?: keyof typeof payments;
  active?: "yes" | "no";
  mine?: Assignment[];
  since?: string;
  until?: string;
} & Partial<Record<Team, string>>;
export type Layout = {
  columns: Column[];
  filters: Filters;
  sort: Column;
  direction: "asc" | "desc";
};
export type View = Layout & { id: string; name: string };
export type Preferences = {
  revision: number;
  cards: Card[];
  compact: boolean;
  columns: Column[];
  views: View[];
  defaultId: string;
};

export function defaultCards(area: Area, admin: boolean): Card[] {
  if (area === "clients") return ["total", "linked", "missing"];
  const list: Card[] = ["total", "published", "draft"];
  if (admin) list.push("archived");
  return area === "mine"
    ? ["total", "created", "assigned", "responsible"]
    : list;
}
export function availableCards(area: Area, admin: boolean): Card[] {
  if (area === "clients") return defaultCards(area, admin);
  const extra: Card[] =
    area === "mine" ? ["created", "assigned", "responsible"] : [];
  return [...defaultCards("scopes", admin), "six", "year", ...extra];
}
export function initialPreferences(area: Area, admin: boolean): Preferences {
  return {
    revision: 0,
    columns:
      area === "clients"
        ? ["client", "active", "status", "manager", "date"]
        : ["client", "status", "manager", "payment", "date"],
    cards: defaultCards(area, admin),
    compact: false,
    views: [],
    defaultId: "",
  };
}
export function initialLayout(
  area: Area,
  prefs: Preferences,
  viewId = prefs.defaultId,
): Layout {
  const view = prefs.views.find((v) => v.id === viewId);
  if (view)
    return {
      columns: view.columns,
      filters: view.filters,
      sort: view.sort,
      direction: view.direction,
    };
  const preferredSort = area === "clients" ? "client" : "date";
  return {
    columns: prefs.columns,
    filters: {},
    sort: prefs.columns.includes(preferredSort) ? preferredSort : "client",
    direction:
      preferredSort === "date" && prefs.columns.includes("date")
        ? "desc"
        : "asc",
  };
}
const dayFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
});
export function localDay(iso?: string | null) {
  return iso ? dayFormatter.format(new Date(iso)) : "";
}
export const formatDay = (day: string) =>
  day ? day.split("-").reverse().join("/") : "—";
export function monthsAgo(today: string, n: number) {
  const date = new Date(today + "T00:00:00Z");
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() - n + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}
export function cnpj(raw?: string | null) {
  const value = raw?.replace(/[.\/\s-]/g, "").toUpperCase() || "";
  return value.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
}
export function status(row: RecordRow) {
  return row.status
    ? statuses[row.status]
    : row.linked
      ? "Acesso restrito"
      : "Sem escopo";
}
export function value(row: RecordRow, column: Column) {
  switch (column) {
    case "client":
      return row.client || "Sem razão social";
    case "date":
      return formatDay(localDay(row.date));
    case "active":
      return row.active ? "Ativo" : "Inativo";
    case "status":
      return status(row);
    case "version":
      return row.version ? "v" + row.version : "—";
    case "payment":
      return row.scopeId ? payments[row.payment ?? "unknown"] : "—";
    default:
      return Object.values(row[column] ?? {}).join(", ") || "—";
  }
}

export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function matchesQuery(r: RecordRow, query: string) {
  const term = normalize(query.trim());
  const number = term.replace(/[.\/\s-]/g, "");
  return (
    normalize([r.client, r.alias].join(" ")).includes(term) ||
    (!!number &&
      cnpj(r.cnpj)
        .replace(/[.\/\s-]/g, "")
        .toLowerCase()
        .includes(number))
  );
}
export function matches(r: RecordRow, f: Filters, today: string) {
  if (f.q && !matchesQuery(r, f.q)) return false;
  if (f.status && f.status !== r.status) return false;
  if (f.link && (f.link === "linked") !== r.linked) return false;
  if (f.active && (f.active === "yes") !== r.active) return false;
  if (f.payment && (!r.scopeId || f.payment !== (r.payment ?? "unknown")))
    return false;
  if (f.mine?.some((k) => !r.mine?.includes(k))) return false;
  if (f.since || f.until || f.age) {
    const date = localDay(r.date);
    if (
      !date ||
      (f.since && date < f.since) ||
      (f.until && date > f.until) ||
      (f.age && date > monthsAgo(today, +f.age))
    )
      return false;
  }
  return teamFields.every((k) => !f[k] || Object.hasOwn(r[k] ?? {}, f[k]));
}
export function cardFilter(card: Card): Filters {
  switch (card) {
    case "total":
      return {};
    case "year":
    case "six":
      return { age: card === "year" ? "12" : "6" };
    case "missing":
    case "linked":
      return { link: card };
    case "created":
    case "assigned":
    case "responsible":
      return { mine: [card] };
    default:
      return { status: card };
  }
}
export function withoutCards(f: Filters, area: Area): Filters {
  const base = { ...f };
  if (area === "clients") delete base.link;
  else {
    delete base.status;
    delete base.age;
    delete base.mine;
  }
  return base;
}
export function selectedCard(card: Card, f: Filters, area: Area) {
  if (card === "total")
    return area === "clients"
      ? !f.link
      : !f.status && !f.age && !f.mine?.length;
  const target = cardFilter(card);
  return target.mine
    ? !!f.mine?.includes(target.mine[0])
    : Object.entries(target).every(([k, v]) => f[k as keyof Filters] === v);
}
export function toggleCard(card: Card, f: Filters, area: Area) {
  const base = withoutCards(f, area);
  const target = cardFilter(card);
  if (target.mine) {
    const mine = selectedCard(card, f, area)
      ? f.mine?.filter((k) => k !== target.mine?.[0])
      : [...(f.mine ?? []), ...target.mine];
    return mine?.length ? { ...f, mine } : { ...f, mine: undefined };
  }
  return selectedCard(card, f, area) ? base : { ...base, ...target };
}
const collator = new Intl.Collator("pt-BR", {
  numeric: true,
  sensitivity: "base",
});
export function results(rows: RecordRow[], layout: Layout, today: string) {
  const { sort, filters, direction } = layout;
  const key = (r: RecordRow) =>
    sort === "date" ? (r.date ?? "") : value(r, sort);
  return rows
    .filter((row) => matches(row, filters, today))
    .sort(
      (a, b) =>
        (direction === "asc" ? 1 : -1) * collator.compare(key(a), key(b)) ||
        a.id.localeCompare(b.id),
    );
}
export function optionsFor(rows: RecordRow[], key: Team) {
  const options = new Map<string, string>();
  for (const row of rows)
    for (const [id, label] of Object.entries(row[key] ?? {}))
      options.set(id, label);
  return [...options].sort((a, b) => collator.compare(a[1], b[1]));
}
export function exportFields(area: Area, visible?: Column[]) {
  return (visible ?? (Object.keys(columns) as Column[])).filter(
    (k) => k !== "client" && (k !== "active" || area === "clients"),
  );
}
