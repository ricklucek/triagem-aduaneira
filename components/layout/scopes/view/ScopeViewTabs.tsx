"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, LayoutDashboard, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScopeViewTab = {
  id: string;
  label: string;
  icon: LucideIcon;
  content: React.ReactNode;
};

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
  const items = [
    { id: "resumo", label: "Resumo", icon: LayoutDashboard },
    ...tabs,
  ];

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
            {items.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
                {counts[id] != null ? " (" + counts[id] + ")" : ""}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 size-4" />
        </div>
        <div className="hidden grid-cols-[repeat(6,auto)] gap-x-1 gap-y-1 py-2 @4xl:grid @7xl:gap-x-2">
          {items.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              replace
              href={href(id)}
              aria-current={id === active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-1.5 rounded-lg px-1.5 py-2 text-[13px] font-medium transition-colors @5xl:px-2 @5xl:text-sm @7xl:gap-2 @7xl:px-3",
                id === active
                  ? "bg-casco-red/10 text-casco-red dark:bg-red-400/15 dark:text-red-300"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon
                aria-hidden="true"
                className="hidden size-4 shrink-0 @min-[68rem]:block"
              />
              {label}
              {counts[id] != null && (
                <span
                  className="rounded-md bg-muted px-1.5 py-0.5 text-xs tabular-nums"
                  aria-hidden="true"
                >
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
              ? "print:hidden rounded-2xl bg-card p-4 @lg:p-6"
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
