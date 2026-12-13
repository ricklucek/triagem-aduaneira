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
import ScopesBySectorSection from "@/components/dashboard/admin/ScopesBySector";
import ClientsBySectorSection from "@/components/dashboard/admin/ClientsBySector";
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

function TeamPanel({ panels, admin }: IndicatorsProps & { admin: boolean }) {
  const [tagId, setTagId] = useState<string>();
  return (
    <>
      <DashboardProfileFilter
        tagId={tagId}
        onTagChange={setTagId}
        description="Aplique um perfil aos indicadores e às tabelas da equipe abaixo."
      />
      {summaryKeys.some((key) => panels.includes(key)) && (
        <TeamMetrics key={tagId} panels={panels} tagId={tagId} />
      )}
      {panels.includes("scopesBySector") && (
        <div className="h-105 w-full">
          <ScopesBySectorSection tagId={tagId} />
        </div>
      )}
      {panels.includes("clientsBySector") && (
        <div className="h-105 w-full">
          <ClientsBySectorSection tagId={tagId} />
        </div>
      )}
      {admin && panels.includes("services") && (
        <ServicesSection tagId={tagId} />
      )}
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
        {!!pending.length && <PendingOverview role={role} chosen={pending} />}
        {showMetrics && (role === "admin" || role === "comercial") && (
          <TeamPanel panels={panels} admin={role === "admin"} />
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
