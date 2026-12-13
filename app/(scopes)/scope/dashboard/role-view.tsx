"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageActions } from "@/components/ui/page-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { PendingOverview } from "@/components/dashboard/pending-overview";
import { pendingByRole } from "@/components/scope/directory/pending";
import { toast } from "@/components/ui/toast";
import PanelSettings from "@/components/dashboard/panel-settings";
import {
  panelLabels,
  visiblePanels,
  type Panel,
} from "@/components/dashboard/preferences";
import type { UserRole } from "@/lib/api/types/auth-api";
import { useAdminDashboardMetrics } from "@/lib/api/hooks/use-dashboards";
import {
  useCountUserAssignments,
  useScopes,
} from "@/lib/api/hooks/use-scope-api";
import { useClients } from "@/lib/api/hooks/use-clients-api";
import TeamLookup from "@/components/dashboard/admin/TeamLookup";
import { useDirectoryRows } from "@/components/scope/directory/use-directory-rows";
import ServicesSection from "@/components/dashboard/admin/ServicesSection";
import DashboardProfileFilter from "@/components/dashboard/admin/DashboardProfileFilter";

type IndicatorsProps = { panels: Panel[] };

function Metric({
  id,
  value,
  loading,
  error,
}: {
  id: Panel;
  value?: number;
  loading: boolean;
  error?: Error;
}) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-2xl border bg-card p-4 shadow-xs">
      <dt className="text-sm font-medium text-muted-foreground">
        {panelLabels[id]}
      </dt>
      <dd
        aria-live="polite"
        className="font-heading text-3xl font-semibold tabular-nums"
      >
        {loading ? (
          <Skeleton className="h-8 w-16" aria-label="Carregando…" />
        ) : error || value === undefined ? (
          <span className="text-sm font-medium text-muted-foreground">
            Indisponível
          </span>
        ) : (
          value.toLocaleString("pt-BR")
        )}
      </dd>
    </div>
  );
}

const grid =
  "grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]";

const summaryKeys = [
  "totalScopes",
  "monthCreatedScopes",
  "weekCreatedScopes",
  "outdatedScopes",
  "totalEnabledServices",
  "totalDistinctServices",
] as const;

const creationKeys = ["monthCreatedScopes", "weekCreatedScopes"] as const;
const overviewKeys = ["totalScopes", ...creationKeys] as const;

function TeamMetrics({ panels, tagId }: IndicatorsProps & { tagId?: string }) {
  const metrics = useAdminDashboardMetrics({ status: "published", tagId });
  return (
    <dl className={grid}>
      {summaryKeys
        .filter((id) => panels.includes(id))
        .map((id) => (
          <Metric
            key={id}
            id={id}
            value={metrics.data?.[id]}
            loading={metrics.isLoading}
            error={metrics.error}
          />
        ))}
    </dl>
  );
}

function TeamPanel({
  panels,
  role,
}: IndicatorsProps & { role: "admin" | "comercial" }) {
  const [tagId, setTagId] = useState<string>();
  const pending = pendingByRole[role].filter((key) => panels.includes(key));
  const ages = pending.includes("six") || pending.includes("year");
  const scopes = panels.includes("scopesBySector");
  const clients = panels.includes("clientsBySector");
  const services = role === "admin" && panels.includes("services");
  const directory = useDirectoryRows(
    ages || pending.includes("draft") || scopes || clients ? "scopes" : null,
  );
  const creation = creationKeys.filter((key) => panels.includes(key));
  const combined = ages && !directory.error;
  const metrics = useAdminDashboardMetrics(
    { status: "published" },
    combined && creation.length > 0,
  );
  // O histórico e as pendências são gerais. Quando a equipe é filtrada,
  // mostre os totais desse perfil separadamente, com o mesmo recorte das tabelas.
  const otherMetrics = summaryKeys.filter(
    (key) =>
      panels.includes(key) &&
      (!combined || !overviewKeys.some((id) => id === key)),
  );
  const team = !!(scopes || clients || services || otherMetrics.length);
  const teamMetrics =
    tagId && team
      ? summaryKeys.filter((key) => panels.includes(key))
      : otherMetrics;

  return (
    <>
      {!!pending.length && (
        <PendingOverview
          role={role}
          chosen={pending}
          scopeDirectory={directory}
          refreshMetrics={creation.length ? metrics.mutate : undefined}
          creationSummary={
            creation.length > 0 && (
              <dl className="mt-3 flex divide-x rounded-xl bg-muted/60 py-3">
                {creation.map((id) => (
                  <div key={id} className="flex-1 px-3">
                    <dt className="text-xs text-muted-foreground">
                      {panelLabels[id]}
                    </dt>
                    <dd className="mt-1 font-heading text-xl font-semibold tabular-nums">
                      {metrics.isLoading ? (
                        <Skeleton
                          className="h-6 w-10"
                          aria-label="Carregando…"
                        />
                      ) : metrics.error || metrics.data?.[id] === undefined ? (
                        <span className="text-xs font-normal text-muted-foreground">
                          Indisponível
                        </span>
                      ) : (
                        metrics.data[id].toLocaleString("pt-BR")
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )
          }
        />
      )}
      {team && <DashboardProfileFilter tagId={tagId} onTagChange={setTagId} />}
      {teamMetrics.length > 0 && (
        <TeamMetrics
          key={"metrics:" + tagId}
          panels={teamMetrics}
          tagId={tagId}
        />
      )}
      {(scopes || clients) && (
        <TeamLookup
          tagId={tagId}
          scopes={scopes}
          clients={clients}
          directory={directory}
        />
      )}
      {services && <ServicesSection key={tagId} tagId={tagId} />}
    </>
  );
}

function Assignments({ panels }: IndicatorsProps) {
  const { data, isLoading, error } = useCountUserAssignments();
  return (
    <>
      {panels.includes("assignments") && (
        <Metric
          id="assignments"
          value={data?.find((row) => row.type === "assigned_user_id")?.count}
          loading={isLoading}
          error={error}
        />
      )}
      {panels.includes("created") && (
        <Metric
          id="created"
          value={data?.find((row) => row.type === "created_by_id")?.count}
          loading={isLoading}
          error={error}
        />
      )}
    </>
  );
}

function OperationsPanel({ panels }: IndicatorsProps) {
  const published = useScopes(
    panels.includes("totalScopes")
      ? { activity: "active", status: "published", limit: 1, offset: 0 }
      : null,
  );
  return (
    <dl className={grid}>
      {(panels.includes("assignments") || panels.includes("created")) && (
        <Assignments panels={panels} />
      )}
      {panels.includes("totalScopes") && (
        <Metric
          id="totalScopes"
          value={published.data?.total}
          loading={published.isLoading}
          error={published.error}
        />
      )}
    </dl>
  );
}

function ClientMetric({
  id,
}: {
  id: "clients" | "activeClients" | "inactiveClients";
}) {
  const { data, isLoading, error } = useClients({
    scope_status: "published",
    limit: 1,
    offset: 0,
    ...(id === "clients" ? {} : { ativo: id === "activeClients" }),
  });
  return (
    <Metric id={id} value={data?.total} loading={isLoading} error={error} />
  );
}

const clientMetrics = ["clients", "activeClients", "inactiveClients"] as const;

export default function DashboardRoleView({
  role,
  cookieName,
  initialPanels,
}: {
  role: UserRole;
  cookieName: string;
  initialPanels: Panel[];
}) {
  const [panels, setPanels] = useState(initialPanels);
  const pending = pendingByRole[role].filter((key) => panels.includes(key));
  const showMetrics = panels.length > pending.length;
  const router = useRouter();
  function save(selection: Panel[]) {
    const next = visiblePanels(role, selection.join("."));
    const cookie = cookieName + "=" + next.join(".");
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      cookie + "; Path=/; Max-Age=31536000; SameSite=Lax" + secure;
    if (!document.cookie.split("; ").includes(cookie)) {
      toast.error("Não foi possível salvar a seleção neste navegador.");
      return false;
    }
    setPanels(next);
    router.refresh();
    toast.success("Painel atualizado.");
    return true;
  }

  return (
    <div className="@container min-h-full w-full min-w-0 bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
            Visão geral
          </h1>
          <PageActions label="Ações da visão geral">
            <PanelSettings role={role} selected={panels} onSave={save} />
          </PageActions>
        </div>
        {role === "admin" || role === "comercial" ? (
          <TeamPanel panels={panels} role={role} />
        ) : (
          !!pending.length && <PendingOverview role={role} chosen={pending} />
        )}
        {showMetrics && role === "operacao" && (
          <OperationsPanel panels={panels} />
        )}
        {showMetrics && role === "credenciamento" && (
          <dl className={grid}>
            {clientMetrics
              .filter((id) => panels.includes(id))
              .map((id) => (
                <ClientMetric key={id} id={id} />
              ))}
          </dl>
        )}
      </div>
    </div>
  );
}
