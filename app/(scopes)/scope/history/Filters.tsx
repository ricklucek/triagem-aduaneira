import { useState } from "react";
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
import type {
  AuditEventFilters,
  AuditEventOptions,
} from "@/lib/api/types/audit-api";
import type { useAuditEventOptions } from "@/lib/api/hooks/use-audit-api";
import { formatDay } from "@/components/scope/directory/model";
import { actionLabel, moduleLabel, recentDays } from "./history-model";

export function activeFilters(
  f: AuditEventFilters,
  options?: AuditEventOptions,
) {
  const chips: [keyof AuditEventFilters, string][] = [];
  if (f.q) chips.push(["q", "Busca: " + f.q]);
  if (f.module) chips.push(["module", moduleLabel(f.module)]);
  if (f.action) chips.push(["action", actionLabel(f.action)]);
  if (f.actorUserId)
    chips.push([
      "actorUserId",
      "Autor: " +
        (options?.actors.find((a) => a.id === f.actorUserId)?.name ||
          "selecionado"),
    ]);
  if (f.dateFrom) chips.push(["dateFrom", "De " + formatDay(f.dateFrom)]);
  if (f.dateTo) chips.push(["dateTo", "Até " + formatDay(f.dateTo)]);
  return chips;
}

export function Filters({
  initial,
  options,
  apply,
  close,
}: {
  initial: AuditEventFilters;
  options: ReturnType<typeof useAuditEventOptions>;
  apply: (f: AuditEventFilters) => void;
  close: () => void;
}) {
  const [values, setValues] = useState(initial);
  const { data, error, isLoading, mutate } = options;
  const invalid =
    !!values.dateFrom && !!values.dateTo && values.dateFrom > values.dateTo;
  const actors = new Map(
    (data?.actors ?? [])
      .filter((a) => a.id)
      .map((a) => [a.id!, a.name || a.email]),
  );
  const choices = [
    [
      "module",
      "Módulo",
      "Todos os módulos",
      data?.modules.map((m) => [m, moduleLabel(m)]),
    ],
    [
      "action",
      "Ação",
      "Todas as ações",
      data?.actions.map((a) => [a, actionLabel(a)]),
    ],
    ["actorUserId", "Autor", "Todos os autores", Array.from(actors)],
  ] as const;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b p-6">
          <SheetTitle>Filtros do histórico</SheetTitle>
          <SheetDescription>
            Combine período, módulo, ação e autor.
          </SheetDescription>
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalid) apply(values);
          }}
        >
          <div className="grid gap-5 overflow-y-auto p-5 text-sm">
            <fieldset className="grid min-w-0 gap-3">
              <legend className="mb-3 font-semibold">Período</legend>
              <div className="flex flex-wrap gap-2">
                {[1, 7, 30].map((days) => (
                  <Button
                    key={days}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-lg"
                    onClick={() =>
                      setValues({ ...values, ...recentDays(days) })
                    }
                  >
                    {days === 1 ? "Hoje" : days + " dias"}
                  </Button>
                ))}
              </div>
              <div className="grid min-w-0 gap-2 min-[390px]:grid-cols-2">
                {(["dateFrom", "dateTo"] as const).map((key) => (
                  <label
                    key={key}
                    className="grid min-w-0 gap-1.5 text-xs font-medium"
                  >
                    {key === "dateFrom" ? "De" : "Até"}
                    <Input
                      type="date"
                      aria-invalid={invalid}
                      value={values[key] ?? ""}
                      onChange={(e) =>
                        setValues({
                          ...values,
                          [key]: e.target.value || undefined,
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              {invalid && (
                <p role="alert" className="text-xs text-destructive">
                  A data final deve ser igual ou posterior à inicial.
                </p>
              )}
            </fieldset>
            {error ? (
              <div role="alert" className="grid gap-2">
                Não foi possível carregar as opções.
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void mutate()}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : (
              choices.map(([key, label, all, rows]) => (
                <label key={key} className="grid min-w-0 gap-2 font-medium">
                  {label}
                  <select
                    disabled={isLoading}
                    className="h-10 w-full min-w-0 truncate rounded-lg border bg-background px-3 text-sm font-normal"
                    value={values[key] ?? ""}
                    onChange={(e) =>
                      setValues({
                        ...values,
                        [key]: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">{all}</option>
                    {rows?.map(([id, text]) => (
                      <option key={id} value={id}>
                        {text}
                      </option>
                    ))}
                  </select>
                </label>
              ))
            )}
          </div>
          <SheetFooter className="flex-row flex-wrap justify-end border-t">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setValues({ q: initial.q })}
            >
              Limpar
            </Button>
            <Button type="submit" disabled={invalid}>
              Aplicar filtros
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
