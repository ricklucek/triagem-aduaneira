"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { PageActions } from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import { statuses } from "@/components/scope/directory/model";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const labels = { ...statuses, active: "Ativo", inactive: "Inativo" };
type Status = keyof typeof labels;

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold",
        status === "inactive" || status === "archived"
          ? "bg-muted text-muted-foreground"
          : status !== "draft"
            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}

export function CompanyHeading({
  company,
  status,
  fallbackHref,
  relatedLink,
  actionsLabel,
  children,
}: {
  company: { name: string; alias?: string | null; document: string };
  status: Status;
  fallbackHref: string;
  relatedLink?: ReactNode;
  actionsLabel: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(company.document);
      setCopied(true);
      toast.success("CNPJ copiado.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(
        "Não foi possível copiar. Selecione o CNPJ e copie manualmente.",
      );
    }
  }
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-4 @3xl:grid-cols-[auto_minmax(0,1fr)_auto] @3xl:gap-x-4 print:block">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="-ml-2 rounded-lg text-muted-foreground print:hidden"
        title="Voltar"
        aria-label="Voltar"
        onClick={() =>
          window.history.length > 1 ? router.back() : router.push(fallbackHref)
        }
      >
        <ArrowLeft className="size-[1.125rem]" />
      </Button>
      <div className="col-span-full row-start-2 flex min-w-0 items-start gap-4 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
        <div className="hidden shrink-0 rounded-2xl bg-casco-red/10 p-3.5 text-casco-red @lg:block dark:text-red-300">
          <Building2 className="size-7" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="font-heading text-xl font-bold tracking-tight wrap-anywhere @lg:text-2xl @6xl:text-[1.65rem]">
              {company.name}
            </h1>
            <StatusBadge status={status} />
          </div>
          {company.alias && (
            <p className="mt-1 text-sm font-medium wrap-anywhere text-muted-foreground @lg:text-base">
              {company.alias}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {company.document && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <span className="text-muted-foreground">CNPJ</span>{" "}
                {company.document}
                <Button
                  aria-label="Copiar CNPJ"
                  title="Copiar CNPJ"
                  variant="ghost"
                  size="icon-xs"
                  className="text-muted-foreground print:hidden"
                  onClick={copy}
                >
                  {copied ? <Check /> : <Copy />}
                </Button>
              </span>
            )}
            {relatedLink}
          </div>
        </div>
      </div>
      {children && (
        <PageActions
          label={actionsLabel}
          className="col-start-2 row-start-1 justify-self-end @3xl:col-start-3"
        >
          {children}
        </PageActions>
      )}
    </div>
  );
}
