"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ChartBar } from "lucide-react";
import { useAdminServicesMetrics } from "@/lib/api/hooks/use-dashboards";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { panelLabels } from "../preferences";

const operations = {
  IMPORTACAO: { label: "Importação", icon: ArrowDownToLine },
  EXPORTACAO: { label: "Exportação", icon: ArrowUpFromLine },
} as const;

export default function ServicesSection({ tagId }: { tagId?: string }) {
  const { data, isLoading, error, mutate } = useAdminServicesMetrics({
    status: "published",
    tagId,
  });
  const [operation, setOperation] =
    useState<keyof typeof operations>("IMPORTACAO");
  const items = (data?.items ?? [])
    .filter(
      (item) =>
        item.operationType === "AMBOS" || item.operationType === operation,
    )
    .sort(
      (a, b) =>
        b.totalScopes - a.totalScopes ||
        a.serviceName.localeCompare(b.serviceName, "pt-BR"),
    );
  return (
    <section
      aria-label={panelLabels.services}
      className="min-w-0 rounded-2xl border bg-card shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 @lg:px-5">
        <div>
          <h3 className="flex items-center gap-2 font-semibold">
            <ChartBar className="size-[18px] text-action" />
            {panelLabels.services}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Percentual dos escopos publicados do perfil selecionado que incluem
            cada serviço.
          </p>
        </div>
        <div
          role="group"
          aria-label="Operação dos serviços"
          className="flex max-w-full rounded-lg bg-muted p-1"
        >
          {(["IMPORTACAO", "EXPORTACAO"] as const).map((id) => {
            const { icon: Icon, label } = operations[id];
            return (
              <Button
                key={id}
                size="sm"
                variant="ghost"
                aria-pressed={id === operation}
                onClick={() => setOperation(id)}
                className="px-2 text-muted-foreground aria-pressed:bg-card aria-pressed:text-action aria-pressed:shadow-xs"
              >
                <Icon className="hidden @sm:block" />
                {label}
              </Button>
            );
          })}
        </div>
      </div>
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-center gap-3 p-6 text-sm"
        >
          Não foi possível consultar os serviços.
          <Button variant="outline" size="sm" onClick={() => void mutate()}>
            Tentar novamente
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid gap-3 p-5" role="status">
          <span className="sr-only">Carregando serviços…</span>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
      ) : !items.length ? (
        <p
          role="status"
          className="p-8 text-center text-sm text-muted-foreground"
        >
          Nenhum serviço encontrado para os filtros selecionados.
        </p>
      ) : (
        <ol className="divide-y px-4 py-1 @lg:px-5">
          {items.map((item) => {
            const percentage = item.occurrencesPercentage;
            const sameService = items.some(
              (other) =>
                other.serviceCatalogId === item.serviceCatalogId &&
                other.currency !== item.currency,
            );
            return (
              <li
                key={[item.serviceCatalogId, item.currency].join(":")}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-2 py-3 text-sm tabular-nums @3xl:grid-cols-[minmax(12rem,0.8fr)_1fr_7rem_5rem] @3xl:gap-x-5"
              >
                <span className="min-w-0 font-medium wrap-anywhere">
                  {item.serviceName.replace(
                    /\s+[-–]\s+(Importação|Exportação)$/i,
                    "",
                  )}
                  {item.operationType === "AMBOS" && " · Ambas"}
                  {sameService && " · " + item.currency}
                </span>
                <div
                  aria-hidden
                  className="order-last col-span-full h-2 overflow-hidden rounded-full bg-muted @3xl:order-none @3xl:col-span-1"
                >
                  <div
                    className={cn(
                      "h-full rounded-full",
                      operation === "IMPORTACAO"
                        ? "bg-casco-red dark:bg-action"
                        : "bg-emerald-600 dark:bg-emerald-400",
                    )}
                    style={{
                      width: Math.min(100, Math.max(0, percentage)) + "%",
                    }}
                  />
                </div>
                <span className="text-right text-xs text-muted-foreground @lg:text-sm">
                  {item.totalScopes.toLocaleString("pt-BR")}{" "}
                  {item.totalScopes === 1 ? "escopo" : "escopos"}
                </span>
                <strong className="text-right font-semibold">
                  {percentage.toLocaleString("pt-BR", {
                    maximumFractionDigits: 2,
                  })}
                  %
                </strong>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
