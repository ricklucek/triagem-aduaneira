import type { ClientApi } from "@/lib/api/types/client-api";

export interface MetricCard {
  label: string;
  value: number;
  unit?: string;
}

export interface GroupedMetric {
  group: string;
  total: number;
}

export interface AdminDashboardResponse {
  createdLastMonth: number;
  outdatedScopes: number;
  scopesByPerson: GroupedMetric[];
  scopesBySector: GroupedMetric[];
  comercialAveragePrice: number;
  totalScopes: number;
  totalEnabledServices?: number;
  totalDistinctServices?: number;
  totalServicesAmount?: number;
}

export interface AdminDashboardMetricsFilters {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  tagId?: string;
}

export interface AdminDashboardMetricsResponse {
  totalScopes: number;
  totalEnabledServices: number;
  totalDistinctServices: number;
  totalServicesAmount: number;
  outdatedScopes: number;
  monthCreatedScopes: number;
  weekCreatedScopes: number;
}

export interface ScopeByUserItem {
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  userSetor: string;
  userTags: UserTag[];
  totalScopes: number;
  scopes?: Array<{
    id: string;
    status: string;
    clientId: string;
    clientName: string;
    clientCnpj: string;
    responsibleUserId: string | null;
    createdAt: string;
    updatedAt: string;
    lastPublishedAt: string | null;
  }>;
  scopesLimit?: number;
  scopesTruncated?: boolean;
}

export interface ScopesByUserFilters extends AdminDashboardMetricsFilters {
  groupBy: string | undefined
  includeScopes?: boolean;
  scopesLimitPerUser?: number;
}

export interface ScopesByUserResponse {
  items: ScopeByUserItem[];
  totalUsers: number;
  totalScopes: number;
  tagId?: string | null;
}

export interface UserScopeItem {
  id: string;
  status: string;
  clientId: string;
  clientName: string;
  clientCnpj: string;
  responsibleUserId: string | null;
  createdAt: string;
  updatedAt: string;
  lastPublishedAt: string | null;
}

export interface UserScopesResponse {
  items: UserScopeItem[];
  total: number;
  offset: number;
  limit: number;
}

export interface ClientsByUserFilters extends AdminDashboardMetricsFilters {
  groupBy: string | undefined;
  includeClients?: boolean;
  clientsLimitPerUser?: number;
}

export interface ClientsByUserItem {
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  userSetor: string;
  userTags: UserTag[];
  totalClients: number;
  clients?: ClientApi[];
  clientsLimit?: number;
  clientsTruncated?: boolean;
}

export interface ClientsByUserResponse {
  items: ClientsByUserItem[];
  totalUsers: number;
  totalClients: number;
  tagId?: string | null;
}

export interface ServiceMetricItem {
  serviceCatalogId: string;
  serviceCode: string;
  serviceName: string;
  operationType: "IMPORTACAO" | "EXPORTACAO" | "AMBOS";
  currency: string;
  totalOccurrences: number;
  occurrencesPercentage: number;
  totalScopes: number;
  totalAmount: number;
  averageAmount: number | null;
  minAmount: number | null;
  maxAmount: number | null;
}

export interface ServicesMetricsFilters extends AdminDashboardMetricsFilters {
  operationType?: "IMPORTACAO" | "EXPORTACAO" | "AMBOS";
  serviceCode?: string;
}

export interface ServicesMetricsResponse {
  items: ServiceMetricItem[];
  totalServices: number;
  totalOccurrences: number;
  totalAmount: number;
}


export interface ServiceByScopeItem {
  scopeServiceId: string;
  scopeId: string;
  scopeStatus: string;
  scopeCreatedAt: string;
  scopeUpdatedAt: string;
  createdById: string;
  createdByName: string;
  clientId: string;
  clientName: string;
  clientCnpj: string;
  serviceCatalogId: string;
  serviceCode: string;
  serviceName: string;
  operationType: "IMPORTACAO" | "EXPORTACAO" | "AMBOS";
  pricingType: string;
  amount: number;
  currency: string;
  serviceResponsibleUserId: string | null;
  extraData: Record<string, unknown>;
}

export interface ServicesByScopeFilters extends ServicesMetricsFilters {
  createdById?: string;
  responsibleUserId?: string;
  clientId?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface ServicesByScopeResponse {
  items: ServiceByScopeItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface ComercialDashboardResponse {
  responsibleScopes: number;
  salesAveragePrice: number;
  createdLastMonthAsResponsible: number;
}

export interface CredenciamentoDashboardResponse {
  createdLastMonth: number;
  expiredScopes: number;
  createdByUser: number;
  waitingAdjustment: number;
}

export interface OperacaoDashboardResponse {
  responsibleScopes: number;
  createdLastMonth: number;
  waitingAdjustment: number;
}

export type UserTagColor = "slate" | "blue" | "emerald" | "amber" | "violet" | "rose";

export type UserTag = {
  id: string;
  organization_id: string;
  code: string;
  name: string;
  description?: string | null;
  color: UserTagColor;
  is_master: boolean;
  is_system: boolean;
  active: boolean;
  users_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
};

export type UserSummary = {
  id: string;
  nome: string;
  email: string;
  role: "admin" | "comercial" | "credenciamento" | "operacao";
  setor?: string | null;
  ativo: boolean;
  tags: UserTag[];
  created_at?: string | null;
  updated_at?: string | null;
};

export interface CreateUserPayload {
  nome: string;
  email: string;
  password: string;
  role: "admin" | "comercial" | "credenciamento" | "operacao";
  setor: string;
  ativo?: boolean;
  tag_ids: string[];
}

export type UpdateUserPayload = Partial<CreateUserPayload> & { password?: string };

export type ListUsersParams = {
  q?: string;
  tag_id?: string;
  active?: boolean;
  include_inactive?: boolean;
};

export type CreateUserTagPayload = {
  name: string;
  description?: string;
  color: UserTagColor;
};

export type UpdateUserTagPayload = Partial<CreateUserTagPayload> & {
  active?: boolean;
};
