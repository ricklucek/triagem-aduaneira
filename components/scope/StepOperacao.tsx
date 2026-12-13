"use client";

import { EscopoForm } from "@/domain/scope/types";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  form: EscopoForm;
  errors: Record<string, string>;
  onChange: (next: EscopoForm) => void;
};

export default function StepOperacao({ form, errors, onChange }: Props) {
  function toggle(tipo: "IMPORTACAO" | "EXPORTACAO", checked: boolean) {
    const set = new Set(form.operacao.tipos);
    if (checked) set.add(tipo);
    else set.delete(tipo);

    const tipos = Array.from(set) as ("IMPORTACAO" | "EXPORTACAO")[];

    onChange({
      ...form,
      operacao: {
        ...form.operacao,
        tipos,
        importacao: tipos.includes("IMPORTACAO")
          ? form.operacao.importacao
          : undefined,
        exportacao: tipos.includes("EXPORTACAO")
          ? form.operacao.exportacao
          : undefined,
      },
      servicos: {
        ...form.servicos,
        importacao: tipos.includes("IMPORTACAO")
          ? form.servicos.importacao
          : undefined,
        exportacao: tipos.includes("EXPORTACAO")
          ? form.servicos.exportacao
          : undefined,
      },
    });
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Selecione uma ou mais operações para abrir as etapas correspondentes.
      </p>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {(["IMPORTACAO", "EXPORTACAO"] as const).map((tipo) => {
          const checked = form.operacao.tipos.includes(tipo);
          const Icon =
            tipo === "IMPORTACAO" ? ArrowDownToLine : ArrowUpFromLine;
          return (
            <label
              key={tipo}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl p-4 text-sm font-semibold transition-colors",
                checked
                  ? "bg-casco-red/10 text-primary"
                  : "bg-muted/60 hover:bg-muted",
              )}
            >
              <Icon className="size-5" />
              {tipo === "IMPORTACAO" ? "Importação" : "Exportação"}
              <input
                className="ml-auto"
                name="operacao.tipos"
                type="checkbox"
                checked={checked}
                onChange={(event) => toggle(tipo, event.target.checked)}
              />
            </label>
          );
        })}
      </div>
      {errors["operacao.tipos"] && (
        <p role="alert" className="text-sm text-destructive">
          {errors["operacao.tipos"]}
        </p>
      )}
    </div>
  );
}
