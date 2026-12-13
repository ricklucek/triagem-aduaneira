"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookUser,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  LayoutDashboard,
  Paperclip,
  ReceiptText,
  WalletCards,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ScopeViewTab = {
  id: string;
  label: string;
  content: React.ReactNode;
};

const services = [
  "despacho-aduaneiro",
  "assessoria-especial",
  "frete-internacional",
  "frete-rodoviario",
  "seguro-internacional",
];
const menu = [
  { id: "resumo", label: "Resumo", icon: LayoutDashboard },
  { id: "sobre-empresa", label: "Empresa", icon: Building2 },
  { id: "dados-cliente", label: "Contatos", icon: BookUser },
  { id: "comercial-casco", label: "Equipe", icon: UsersRound },
  { id: services[0], label: "Serviços", icon: BriefcaseBusiness },
  { id: "tributos", label: "Tributos", icon: ReceiptText },
  { id: "financeiro", label: "Financeiro", icon: WalletCards },
  { id: "anexos", label: "Anexos", icon: Paperclip },
];

function useSectionUrl() {
  const pathname = usePathname();
  const search = useSearchParams();
  function href(id: string) {
    const params = new URLSearchParams(search.toString());
    params.set("tab", id);
    return pathname + "?" + params.toString();
  }
  return { href, requested: search.get("tab") };
}

export function SectionLink({
  id,
  children,
  className,
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { href } = useSectionUrl();
  return (
    <Link replace href={href(id)} className={className}>
      {children}
    </Link>
  );
}

export function ScopeViewTabs({
  tabs,
  summary,
  counts,
}: {
  tabs: ScopeViewTab[];
  summary: React.ReactNode;
  counts: Record<string, number | undefined>;
}) {
  const { href, requested } = useSectionUrl();
  const router = useRouter();
  const active = tabs.find((t) => t.id === requested)?.id ?? "resumo";
  const section = services.includes(active) ? services[0] : active;
  const categories = services
    .map((id) => tabs.find((t) => t.id === id))
    .filter((t) => t !== undefined);
  const items = menu.filter(
    (item) => item.id === "resumo" || tabs.some((t) => t.id === item.id),
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <nav
        aria-label="Seções do escopo"
        className="sticky top-16 z-10 -mx-4 border-b bg-card px-4 @lg:-mx-6 @lg:px-6 @5xl:-mx-8 @5xl:px-8 print:hidden"
      >
        <div className="relative flex items-center py-2 @4xl:hidden">
          <select
            aria-label="Seção do escopo"
            className="h-10 w-full appearance-none truncate rounded-lg border bg-background px-3 pr-9 text-sm font-medium"
            value={active}
            onChange={(e) => router.replace(href(e.target.value))}
          >
            {items.map(({ id, label }) =>
              id === services[0] ? (
                <optgroup key={id} label="Serviços">
                  {categories.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={id} value={id}>
                  {label}
                  {counts[id] != null ? " (" + counts[id] + ")" : ""}
                </option>
              ),
            )}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 size-4" />
        </div>
        <div className="hidden items-stretch gap-5 overflow-x-auto @4xl:flex @6xl:gap-7">
          {items.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              replace
              href={href(id === services[0] && section === id ? active : id)}
              aria-current={id === section ? "page" : undefined}
              className={cn(
                "inline-flex h-13 shrink-0 items-center gap-2 border-b-2 text-sm font-medium transition-colors hover:text-foreground",
                id === section
                  ? "border-casco-red text-casco-red dark:text-red-300"
                  : "border-transparent text-muted-foreground",
              )}
            >
              <Icon className="hidden size-4 @6xl:block" />
              {label}
              {counts[id] != null && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums">
                  {counts[id]}
                </span>
              )}
            </Link>
          ))}
        </div>
      </nav>
      {active === "resumo" && (
        <section aria-label="Resumo do escopo" className="min-w-0 print:hidden">
          {summary}
        </section>
      )}
      {section === services[0] && (
        <nav
          aria-label="Tipos de serviço"
          className="hidden flex-wrap gap-2 @4xl:flex print:hidden!"
        >
          {categories.map((t) => (
            <Link
              key={t.id}
              replace
              href={href(t.id)}
              aria-current={active === t.id ? "page" : undefined}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm font-medium",
                active === t.id
                  ? "border-casco-red/30 bg-casco-red/5 text-casco-red dark:text-red-300"
                  : "bg-card hover:bg-muted",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      )}
      {/* A exportação e a impressão leem todas as seções, inclusive as não selecionadas. */}
      {tabs.map((tab) => (
        <section
          key={tab.id}
          aria-label={tab.label}
          data-export-tab={tab.label}
          className={cn(
            "min-w-0 grid-cols-1 gap-4",
            tab.id === active ? "grid" : "hidden",
            tab.id === "anexos"
              ? "print:hidden rounded-2xl border bg-card p-4 @lg:p-6"
              : "print:block",
          )}
        >
          <h2 className="mb-3 hidden text-lg font-semibold print:block">
            {tab.label}
          </h2>
          {tab.content}
        </section>
      ))}
    </div>
  );
}
