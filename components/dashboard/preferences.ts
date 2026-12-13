import type { UserRole } from "@/lib/api/types/auth-api";

export const panelLabels = {
  totalScopes: "Escopos publicados",
  monthCreatedScopes: "Criados neste mês",
  weekCreatedScopes: "Criados nesta semana",
  outdatedScopes: "Criados há mais de 365 dias",
  totalEnabledServices: "Serviços habilitados",
  totalDistinctServices: "Tipos de serviço",
  scopesBySector: "Escopos por setor",
  clientsBySector: "Clientes por setor",
  services: "Detalhes dos serviços",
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
  "outdatedScopes",
  "scopesBySector",
  "clientsBySector",
];

export const defaults: Record<UserRole, Panel[]> = {
  admin: [...teamDefaults, "services"],
  comercial: teamDefaults,
  operacao: ["assignments", "created", "totalScopes"],
  credenciamento: ["clients", "activeClients", "inactiveClients"],
};

export const available: Record<UserRole, Panel[]> = {
  admin: [...defaults.admin, "totalEnabledServices", "totalDistinctServices"],
  comercial: [...defaults.comercial, "totalDistinctServices"],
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
