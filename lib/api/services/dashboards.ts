import { API_ROUTES } from "@/lib/api/config/routes";
import { http } from "@/lib/api/config/http";
import type { ListClientsResponse } from "@/lib/api/types/client-api";
import type {
  AdminDashboardMetricsFilters,
  AdminDashboardMetricsResponse,
  AdminDashboardResponse,
  ClientsByUserFilters,
  ClientsByUserResponse,
  ComercialDashboardResponse,
  CredenciamentoDashboardResponse,
  OperacaoDashboardResponse,
  ScopesByUserFilters,
  ScopesByUserResponse,
  ServicesByScopeFilters,
  ServicesByScopeResponse,
  ServicesMetricsFilters,
  ServicesMetricsResponse,
  UserScopesResponse,
} from "@/lib/api/types/dashboard-api";

// A busca na carteira deve abranger todos os vínculos, inclusive após o limite da API.
async function getPortfolio<T>(
  url: string,
  filters?: ScopesByUserFilters | ClientsByUserFilters,
) {
  const items: T[] = [];
  let total: number;
  do {
    const offset = items.length;
    const { data } = await http.get<{
      items: T[];
      total: number;
      offset: number;
    }>(url, { params: { ...filters, limit: 500, offset } });
    total = data.total;
    if (data.offset !== offset || (!data.items.length && offset < total)) {
      throw new Error("Não foi possível carregar a carteira completa.");
    }
    items.push(...data.items);
  } while (items.length < total);
  return { items, total, offset: 0, limit: items.length };
}

export const dashboardApi = {
  async getAdminMetrics(): Promise<AdminDashboardResponse> {
    const { data } = await http.get<AdminDashboardResponse>(
      API_ROUTES.dashboards.admin,
    );
    return data;
  },

  async getAdminDashboardMetrics(
    params?: AdminDashboardMetricsFilters,
  ): Promise<AdminDashboardMetricsResponse> {
    const { data } = await http.get<AdminDashboardMetricsResponse>(
      API_ROUTES.dashboards.adminMetrics,
      { params: { ...params } },
    );
    return data;
  },

  async getAdminScopesByUser(
    params?: ScopesByUserFilters,
  ): Promise<ScopesByUserResponse> {
    const { data } = await http.get<ScopesByUserResponse>(
      API_ROUTES.dashboards.adminScopesByUser,
      { params: { ...params } },
    );
    return data;
  },

  async getAdminUserScopes(
    userId: string,
    params?: ScopesByUserFilters,
  ): Promise<UserScopesResponse> {
    return getPortfolio<UserScopesResponse["items"][number]>(
      API_ROUTES.dashboards.adminUserScopes(userId),
      params,
    );
  },

  async getAdminClientsByUser(
    params?: ClientsByUserFilters,
  ): Promise<ClientsByUserResponse> {
    const { data } = await http.get<ClientsByUserResponse>(
      API_ROUTES.dashboards.adminClientsByUser,
      { params: { ...params } },
    );
    return data;
  },

  async getAdminUserClients(
    userId: string,
    params?: ClientsByUserFilters,
  ): Promise<ListClientsResponse> {
    return getPortfolio<ListClientsResponse["items"][number]>(
      API_ROUTES.dashboards.adminUserClients(userId),
      params,
    );
  },

  async getAdminServicesMetrics(
    params?: ServicesMetricsFilters,
  ): Promise<ServicesMetricsResponse> {
    const { data } = await http.get<ServicesMetricsResponse>(
      API_ROUTES.dashboards.adminServices,
      { params: { ...params } },
    );
    return data;
  },


  async getAdminServicesByScope(
    params?: ServicesByScopeFilters,
  ): Promise<ServicesByScopeResponse> {
    const { data } = await http.get<ServicesByScopeResponse>(
      API_ROUTES.dashboards.adminServicesByScope,
      { params: { ...params } },
    );
    return data;
  },

  async getComercialMetrics(): Promise<ComercialDashboardResponse> {
    const { data } = await http.get<ComercialDashboardResponse>(
      API_ROUTES.dashboards.comercial,
    );
    return data;
  },

  async getCredenciamentoMetrics(): Promise<CredenciamentoDashboardResponse> {
    const { data } = await http.get<CredenciamentoDashboardResponse>(
      API_ROUTES.dashboards.credenciamento,
    );
    return data;
  },

  async getOperacaoMetrics(): Promise<OperacaoDashboardResponse> {
    const { data } = await http.get<OperacaoDashboardResponse>(
      API_ROUTES.dashboards.operacao,
    );
    return data;
  },
};
