import type { UserRole } from "@/lib/api/types/auth-api";
import {
  pendingByRole,
  pendingLabels,
} from "@/components/scope/directory/pending";

export const panelLabels = {
  ...pendingLabels,
  totalScopes: "Escopos publicados",
  monthCreatedScopes: "Criados neste mês",
  weekCreatedScopes: "Criados nesta semana",
  outdatedScopes: "Criados há mais de 365 dias",
  totalEnabledServices: "Serviços habilitados",
  totalDistinctServices: "Tipos de serviço",
  scopesBySector: "Escopos por responsável",
  clientsBySector: "Clientes por analista",
  services: "Serviços nos escopos",
  assignments: "Atribuições como analista",
  created: "Escopos criados por mim",
  clients: "Clientes com escopo publicado",
  activeClients: "Clientes ativos com escopo publicado",
  inactiveClients: "Clientes inativos com escopo publicado",
};

export type Panel = keyof typeof panelLabels;
const teamDefaults: Panel[] = [
  "totalScopes",
  "monthCreatedScopes",
  "weekCreatedScopes",
  "scopesBySector",
  "clientsBySector",
];

export const defaults: Record<UserRole, Panel[]> = {
  admin: [...pendingByRole.admin, ...teamDefaults, "services"],
  comercial: [...pendingByRole.comercial, ...teamDefaults],
  operacao: [
    ...pendingByRole.operacao,
    "assignments",
    "created",
    "totalScopes",
  ],
  credenciamento: [
    ...pendingByRole.credenciamento,
    "clients",
    "activeClients",
    "inactiveClients",
  ],
};

export const available: Record<UserRole, Panel[]> = {
  admin: [
    ...defaults.admin,
    "outdatedScopes",
    "totalEnabledServices",
    "totalDistinctServices",
  ],
  comercial: [...defaults.comercial, "outdatedScopes", "totalDistinctServices"],
  operacao: defaults.operacao,
  credenciamento: defaults.credenciamento,
};

export function panelCookie(userId: string, role: UserRole) {
  return `triagem.panel.${encodeURIComponent(userId)}.${role}`;
}

export function visiblePanels(role: UserRole, stored?: string) {
  const selected = stored?.split(".");
  const filtered = available[role].filter((id) => selected?.includes(id));
  return filtered.length ? filtered : defaults[role];
}
