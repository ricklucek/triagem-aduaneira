import { Info, ShieldCheck, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = {
  label?: string;
  regime?: string | null;
  description?: React.ReactNode | null;
  showDescription?: boolean;
};

export function TaxRegimeStatus({
  label = "Regime",
  regime,
  description,
  showDescription = true,
}: Props) {
  if (!regime) return null;

  const isIntegral = regime === "INTEGRAL";
  const isBenefit = regime === "BENEFICIO";
  const Icon = isBenefit ? TriangleAlert : isIntegral ? ShieldCheck : Info;
  const statusLabel = isBenefit
    ? "Benefício"
    : isIntegral
      ? "Integral"
      : regime;
  const hasDescription =
    description != null && description !== false && description !== "";

  return (
    <div
      data-export-field
      data-export-label={label}
      data-export-value={`${statusLabel}${isBenefit && hasDescription ? ` - ${String(description)}` : ""}`}
      className={cn(
        "min-w-0 break-inside-avoid rounded-xl px-3.5 py-3 [print-color-adjust:exact]",
        isBenefit &&
          "bg-red-50 text-red-950 dark:bg-red-950/35 dark:text-red-100",
        isIntegral &&
          "bg-emerald-50 text-emerald-950 dark:bg-emerald-950/35 dark:text-emerald-100",
        !isBenefit &&
          !isIntegral &&
          "bg-zinc-100 text-foreground dark:bg-white/[0.06]",
      )}
    >
      <p
        className={cn(
          "mb-1.5 text-xs font-semibold uppercase tracking-wide",
          isBenefit && "text-red-700 dark:text-red-300",
          isIntegral && "text-emerald-700 dark:text-emerald-300",
          !isBenefit && !isIntegral && "text-muted-foreground",
        )}
      >
        {label}
      </p>

      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{statusLabel}</span>
      </div>

      {isBenefit && showDescription ? (
        <div className="mt-3 border-t border-red-200 pt-3 dark:border-red-800/70">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
            Detalhes do benefício
          </p>
          <div className="whitespace-pre-line text-sm font-medium wrap-break-word">
            {hasDescription
              ? description
              : "Descrição do benefício não informada."}
          </div>
        </div>
      ) : null}
    </div>
  );
}
