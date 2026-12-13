import {
  Archive,
  BadgeCheck,
  BookUser,
  BriefcaseBusiness,
  Clock3,
  FileCheck2,
  FileClock,
  FilePenLine,
  FileSearch,
  Layers,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import {
  cards,
  cardFilter,
  matches,
  selectedCard,
  withoutCards,
  formatDay,
  localDay,
  monthsAgo,
  type Area,
  type Card,
  type Filters,
  type RecordRow,
} from "./model";
import { cn } from "@/lib/utils";

const icons = {
  total: Layers,
  published: BadgeCheck,
  draft: FilePenLine,
  archived: Archive,
  six: Clock3,
  year: FileClock,
  linked: FileCheck2,
  missing: FileSearch,
  created: BookUser,
  assigned: UserRoundCheck,
  responsible: BriefcaseBusiness,
};
const colors = {
  total: "var(--primary)",
  published: "#058759",
  draft: "#c77700",
  archived: "#72798a",
  six: "#b85416",
  year: "#8354ad",
  linked: "#058759",
  missing: "#c77700",
  created: "#058759",
  assigned: "#b85416",
  responsible: "#8354ad",
};

function Distribution({ rows, today }: { rows: RecordRow[]; today: string }) {
  const weeks = Array<number>(8).fill(0);
  for (const r of rows) {
    const days = (Date.parse(today) - Date.parse(localDay(r.date))) / 86400000;
    if (days >= 0 && days < 56) weeks[7 - Math.floor(days / 7)]++;
  }
  const max = Math.max(1, ...weeks);
  const coords = weeks.map((n, i) => [i * 14, 30 - (26 * n) / max]);
  const path = coords
    .slice(1)
    .map(
      ([x, y], i) =>
        " C" +
        (x - 7) +
        " " +
        coords[i][1] +
        ", " +
        (x - 7) +
        " " +
        y +
        ", " +
        x +
        " " +
        y,
    )
    .join("");
  return (
    <svg
      className="h-9 w-[46%] max-w-28"
      viewBox="0 0 98 34"
      role="img"
      aria-label={
        "Última atualização por semana (8 semanas): " + weeks.join(", ")
      }
    >
      <path
        d={"M0 " + coords[0][1] + path + " L98 34 H0 Z"}
        fill="currentColor"
        opacity=".08"
      />
      <path
        d={"M0 " + coords[0][1] + path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function Indicators({
  area,
  chosen,
  filters,
  rows,
  today,
  onClick,
}: {
  area: Area;
  chosen: Card[];
  filters: Filters;
  rows: RecordRow[];
  today: string;
  onClick: (key: Card) => void;
}) {
  const base = withoutCards(filters, area);
  const subset = rows.filter((r) => matches(r, base, today));
  const client = area === "clients";
  return (
    <section
      aria-label="Indicadores e filtros rápidos"
      className={cn(
        "grid gap-3 @sm:grid-cols-2",
        chosen.length === 1
          ? "@sm:grid-cols-1"
          : chosen.length === 3
            ? "@2xl:grid-cols-3"
            : chosen.length > 4
              ? "@2xl:grid-cols-3 @7xl:grid-cols-6"
              : "@4xl:grid-cols-4",
      )}
    >
      {chosen.map((id) => {
        const Icon = client && id === "total" ? UsersRound : icons[id];
        const active = selectedCard(id, filters, area);
        const group = subset.filter((row) =>
          matches(row, cardFilter(id), today),
        );
        const color = colors[id];
        const cutoff =
          id === "year" || id === "six"
            ? monthsAgo(today, id === "year" ? 12 : 6)
            : null;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onClick(id)}
            className={cn(
              "flex min-h-28 flex-col justify-between gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs transition-colors hover:border-action/70",
              active && "border-action ring-1 ring-action/10",
            )}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span
                className="rounded-lg p-1.5"
                style={{
                  color,
                  backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`,
                }}
              >
                <Icon size={18} />
              </span>
              {client && id === "total" ? "Total de clientes" : cards[id]}
            </span>
            <span
              className="flex w-full flex-wrap items-end justify-between gap-1"
              style={{ color }}
            >
              <strong className="font-heading text-3xl font-semibold leading-none text-foreground tabular-nums">
                {group.length.toLocaleString("pt-BR")}
              </strong>
              {cutoff ? (
                <span className="text-xs text-muted-foreground">
                  Até {formatDay(cutoff)}
                </span>
              ) : client ? (
                <span className="text-xs text-muted-foreground">
                  {id === "total"
                    ? "Cadastros"
                    : Math.round((100 * group.length) / (subset.length || 1)) +
                      "% do total"}
                </span>
              ) : (
                <Distribution rows={group} today={today} />
              )}
            </span>
          </button>
        );
      })}
    </section>
  );
}
