"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChartNoAxesColumn,
  ChevronRight,
  CircleCheck,
  Clock3,
  FilePenLine,
  ListChecks,
  RefreshCw,
  UserRoundSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/api/types/auth-api";
import { useDirectoryRows } from "@/components/scope/directory/use-directory-rows";
import {
  formatDay,
  localDay,
  matches,
  monthsAgo,
  value,
  type RecordRow,
} from "@/components/scope/directory/model";
import {
  pendingArea,
  pendingFilters,
  pendingHref,
  pendingLabels,
  type PendingKey,
} from "@/components/scope/directory/pending";

const style = {
  six: {
    icon: Clock3,
    title: "Sem atualização · 6+ meses",
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  year: {
    icon: CalendarClock,
    title: "Sem atualização · 12+ meses",
    color: "bg-action/10 text-action",
  },
  draft: {
    icon: FilePenLine,
    title: "Rascunhos",
    color: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  missing: {
    icon: UserRoundSearch,
    title: "Clientes sem escopo",
    color: "bg-muted text-muted-foreground",
  },
};
const number = (n: number) => n.toLocaleString("pt-BR");

type Directory = ReturnType<typeof useDirectoryRows>;
type Group = {
  id: PendingKey;
  rows: RecordRow[];
  source: Directory;
  href: string;
};

function PendingTile({
  group,
  today,
  role,
}: {
  group: Group;
  today: string;
  role: UserRole;
}) {
  const { id, rows, href, source } = group;
  const { icon: Icon, color } = style[id];
  const age = pendingFilters[id].age;
  const hint = age
    ? "Até " + formatDay(monthsAgo(today, Number(age)))
    : id === "missing"
      ? "Sem vínculo"
      : role === "admin"
        ? "Da equipe"
        : "Criados por mim";

  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-action/60 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex items-center gap-2.5 text-sm font-medium">
        <span className={cn("rounded-lg p-2", color)}>
          <Icon className="size-[1.125rem]" />
        </span>
        {pendingLabels[id]}
        <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-action" />
      </span>
      <span className="flex flex-wrap items-end justify-between gap-2">
        {source.error ? (
          <span className="text-sm text-muted-foreground">Indisponível</span>
        ) : source.isLoading || !source.data ? (
          <Skeleton className="h-8 w-14" aria-label="Carregando…" />
        ) : (
          <strong className="font-heading text-3xl leading-none font-semibold tabular-nums">
            {number(rows.length)}
          </strong>
        )}
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
    </Link>
  );
}

function Freshness({
  rows,
  today,
  children,
}: {
  rows: RecordRow[];
  today: string;
  children?: ReactNode;
}) {
  const counts = [
    {
      label: "Menos de 6 meses",
      color: "bg-emerald-600 dark:bg-emerald-400",
      count: 0,
    },
    { label: "6 a menos de 12 meses", color: "bg-amber-500", count: 0 },
    { label: "12 meses ou mais", color: "bg-action", count: 0 },
    { label: "Sem data", color: "bg-zinc-400", count: 0 },
  ];
  const six = monthsAgo(today, 6);
  const year = monthsAgo(today, 12);
  let total = 0;
  for (const row of rows) {
    if (row.status !== "published") continue;
    const day = localDay(row.date);
    counts[!day ? 3 : day <= year ? 2 : day <= six ? 1 : 0].count++;
    total++;
  }
  const bands = counts.filter((b, i) => i < 3 || b.count);
  return (
    <section
      className="flex min-w-0 flex-col rounded-2xl border bg-card p-5 shadow-xs"
      aria-label="Atualização dos publicados"
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <ChartNoAxesColumn className="size-[18px] text-action" /> Última
        atualização
      </h3>
      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <strong className="font-heading text-3xl font-semibold tabular-nums">
          {number(total)}
        </strong>
        <span className="text-sm text-muted-foreground">
          {total === 1 ? "escopo publicado" : "escopos publicados"}
        </span>
      </div>
      <div
        aria-hidden
        className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted"
      >
        {bands.map((b) => (
          <span
            key={b.label}
            className={b.color}
            style={{ flexGrow: b.count }}
          />
        ))}
      </div>
      <ul className="mt-3 mb-auto divide-y text-sm">
        {bands.map((b) => (
          <li
            key={b.label}
            className="flex items-center gap-2 py-2.5 tabular-nums"
          >
            <span className={cn("size-2 shrink-0 rounded-full", b.color)} />
            {b.label}
            <strong className="ml-auto font-semibold">{number(b.count)}</strong>
            <span className="w-12 shrink-0 text-right text-xs text-muted-foreground">
              {total ? Math.round((100 * b.count) / total) + "%" : "—"}
            </span>
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

function Queue({ groups }: { groups: Group[] }) {
  const [selection, select] = useState<PendingKey>();
  const group =
    groups.find((g) => g.id === selection) ??
    groups.find((g) => g.rows.length) ??
    groups[0];
  const { id, rows, source, href } = group;
  const clients = id === "missing";
  const oldest = [...rows]
    .sort(
      (a, b) =>
        (a.date ?? "z").localeCompare(b.date ?? "z") ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 4);
  return (
    <section
      className="flex min-w-0 flex-col rounded-2xl border bg-card shadow-xs"
      aria-label="Pendências mais antigas"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 @lg:px-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <ListChecks className="size-[18px] text-action" /> Mais antigos
        </h3>
        {groups.length > 1 ? (
          <select
            aria-label="Tipo de pendência"
            value={id}
            className="h-9 max-w-full min-w-0 rounded-lg border bg-card px-2 text-sm"
            onChange={(e) => select(e.target.value as PendingKey)}
          >
            {groups.map((g) => (
              <option value={g.id} key={g.id}>
                {style[g.id].title}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-sm text-muted-foreground">
            {pendingLabels[id]}
          </span>
        )}
      </div>
      {source.error ? (
        <p className="m-auto p-6 text-sm text-muted-foreground">
          Não foi possível consultar estes registros.
        </p>
      ) : source.isLoading || !source.data ? (
        <div role="status" className="grid gap-3 p-5">
          <span className="sr-only">Carregando pendências…</span>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      ) : !oldest.length ? (
        <div className="m-auto flex flex-col items-center gap-2 px-5 py-8 text-center text-sm text-muted-foreground">
          <CircleCheck className="size-6 text-emerald-600 dark:text-emerald-400" />
          Nenhuma pendência nesta categoria.
        </div>
      ) : (
        <ul className="divide-y">
          {oldest.map((row) => (
            <li key={row.id}>
              <Link
                className="group flex min-w-0 items-center gap-3 px-4 py-3 text-sm hover:bg-muted/40 @lg:px-5"
                href={(clients ? "/scope/clients/" : "/scope/view/") + row.id}
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span
                    className="truncate font-semibold group-hover:text-action"
                    title={row.client}
                  >
                    {value(row, "client")}
                  </span>
                  {row.alias && (
                    <span
                      className="truncate text-xs text-muted-foreground"
                      title={row.alias}
                    >
                      {row.alias}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground @xl:hidden">
                    Atualizado: {value(row, "date")}
                  </span>
                </span>
                <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums @xl:block">
                  <span className="sr-only">Atualizado em </span>
                  {value(row, "date")}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-action" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        className="mt-auto flex items-center justify-center gap-1.5 border-t px-4 py-3 text-sm font-medium text-action hover:underline"
        href={href}
      >
        {clients ? "Ver lista de clientes" : "Ver lista de escopos"}{" "}
        <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

export function PendingOverview({
  role,
  chosen,
  scopeDirectory,
  creationSummary,
  refreshMetrics,
}: {
  role: UserRole;
  chosen: PendingKey[];
  scopeDirectory?: Directory;
  creationSummary?: ReactNode;
  refreshMetrics?: () => void;
}) {
  const scopeArea = pendingArea(role, "six");
  const localScopes = useDirectoryRows(
    !scopeDirectory && chosen.some((k) => k !== "missing") ? scopeArea : null,
  );
  const scopes = scopeDirectory ?? localScopes;
  const clients = useDirectoryRows(
    chosen.includes("missing") ? "clients" : null,
  );
  const today = localDay(new Date().toISOString());
  const groups = chosen.map((id) => {
    const source = id === "missing" ? clients : scopes;
    return {
      id,
      source,
      href: pendingHref(role, id),
      rows: (source.data?.items ?? []).filter((row) =>
        matches(row, pendingFilters[id], today),
      ),
    };
  });
  const ages = chosen.includes("six") || chosen.includes("year");
  const showBands = ages && !!scopes.data && !scopes.error && !scopes.isLoading;
  const sources = Array.from(new Set(groups.map((group) => group.source)));
  const loading = sources.some((source) => source.isLoading);
  const failed = sources.filter((source) => source.error);
  return (
    <section
      aria-labelledby="pending-heading"
      className="grid min-w-0 grid-cols-1 gap-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="pending-heading" className="text-lg font-semibold">
          {role === "operacao" ? "Pendências dos meus escopos" : "Pendências"}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={loading}
          aria-label="Atualizar pendências"
          onClick={() => {
            sources.forEach((source) => void source.mutate());
            refreshMetrics?.();
          }}
        >
          <RefreshCw className={loading ? "animate-spin" : ""} /> Atualizar
        </Button>
      </div>
      <div
        className={cn(
          "grid min-w-0 gap-3",
          chosen.length > 1 && "@sm:grid-cols-2",
          chosen.length === 4 && "@4xl:grid-cols-4",
          chosen.length === 3 && "@2xl:grid-cols-3",
        )}
      >
        {groups.map((g) => (
          <PendingTile key={g.id} group={g} today={today} role={role} />
        ))}
      </div>
      {!!failed.length && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 text-sm"
        >
          Não foi possível carregar todas as pendências.
          <Button
            size="sm"
            variant="outline"
            onClick={() => failed.forEach((source) => void source.mutate())}
          >
            Tentar novamente
          </Button>
        </div>
      )}
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-4",
          showBands && "@4xl:grid-cols-[minmax(18rem,0.85fr)_minmax(0,1.55fr)]",
        )}
      >
        {showBands && (
          <Freshness rows={scopes.data!.items} today={today}>
            {creationSummary}
          </Freshness>
        )}
        <Queue groups={groups} />
      </div>
    </section>
  );
}
