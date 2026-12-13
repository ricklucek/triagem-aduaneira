import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookUser,
  BriefcaseBusiness,
  Building2,
  CircleAlert,
  Paperclip,
  Route,
  WalletCards,
} from "lucide-react";
import type { EtapaFormulario } from "@/domain/scope/types";
import { cn } from "@/lib/utils";

export type ScopeStep = EtapaFormulario | "ANEXOS";

export const scopeSteps = {
  SOBRE_EMPRESA: { label: "Sobre a Empresa", icon: Building2 },
  CONTATOS: { label: "Contatos", icon: BookUser },
  OPERACAO: { label: "Operação", icon: Route },
  IMPORTACAO: { label: "Importação", icon: ArrowDownToLine },
  SERVICOS_IMPORTACAO: {
    label: "Serviços Importação",
    icon: BriefcaseBusiness,
  },
  EXPORTACAO: { label: "Exportação", icon: ArrowUpFromLine },
  SERVICOS_EXPORTACAO: {
    label: "Serviços Exportação",
    icon: BriefcaseBusiness,
  },
  FINANCEIRO: { label: "Financeiro", icon: WalletCards },
  ANEXOS: { label: "Anexos (opcional)", icon: Paperclip },
};

export function ScopeSteps({
  steps,
  current,
  onSelect,
  disabled,
  issues,
}: {
  steps: ScopeStep[];
  current: ScopeStep;
  onSelect: (step: ScopeStep) => void;
  disabled: boolean;
  issues: Set<ScopeStep>;
}) {
  const index = steps.indexOf(current);
  return (
    <nav
      aria-label="Etapas do escopo"
      className="sticky top-16 z-10 rounded-xl bg-card p-3 @4xl:top-20 @4xl:max-h-[calc(100dvh-10rem)] @4xl:overflow-y-auto @4xl:rounded-2xl"
    >
      <div className="flex items-center gap-4 px-1 pb-3 @4xl:gap-3 @4xl:px-2 @4xl:pt-2 @4xl:pb-4">
        <p
          className="shrink-0 text-xs font-semibold text-muted-foreground"
          aria-live="polite"
        >
          Etapa {index + 1} de {steps.length}
        </p>
        <div aria-hidden className="h-1.5 flex-1 rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-casco-red transition-[width]"
            style={{ width: `${((index + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>
      <select
        className="w-full min-w-0 rounded-lg border bg-card p-2 text-sm font-medium focus-visible:outline-primary @4xl:hidden"
        aria-label="Escolher etapa"
        value={current}
        disabled={disabled}
        onChange={(event) => onSelect(event.target.value as ScopeStep)}
      >
        {steps.map((step) => (
          <option key={step} value={step}>
            {scopeSteps[step].label}
            {issues.has(step) ? " • Revisar" : ""}
          </option>
        ))}
      </select>
      <ol className="hidden gap-1 @4xl:grid">
        {steps.map((step) => {
          const { label, icon: Icon } = scopeSteps[step];
          const active = current === step;
          return (
            <li key={step}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(step)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-left text-sm transition-colors focus-visible:outline-primary disabled:opacity-60",
                  active
                    ? "bg-casco-red/10 font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {label}
                {issues.has(step) && (
                  <>
                    <CircleAlert className="ml-auto size-4 shrink-0 text-destructive" />
                    <span className="sr-only">Revisar</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
