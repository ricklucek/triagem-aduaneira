"use client";

import useSWR from "swr";
import { dashboardApi } from "@/lib/api/services/dashboards";
import { usersApi } from "@/lib/api/services/users";
import { organizationSettingsApi } from "@/lib/api/services/organization-settings";
import { publicApi } from "../services/public";
import type {
  AdminDashboardMetricsFilters,
  ClientsByUserFilters,
  ListUsersParams,
  ScopesByUserFilters,
  ServicesByScopeFilters,
  ServicesMetricsFilters,
} from "../types/dashboard-api";

export function useAdminDashboard() {
  return useSWR("dashboard:admin", dashboardApi.getAdminMetrics);
}

export function useAdminDashboardMetrics(
  filters: AdminDashboardMetricsFilters,
  enabled = true,
) {
  const key = [
    "dashboard:admin:metrics",
    filters.status ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
  ].toLocaleString();

  return useSWR(enabled ? key : null, () =>
    dashboardApi.getAdminDashboardMetrics(filters),
  );
}

export function useAdminScopesByUser(filters: ScopesByUserFilters) {
  const key = [
    "dashboard:admin:scopes-by-user",
    filters.status ?? "",
    filters.groupBy ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.includeScopes ? "includeScopes:true" : "includeScopes:false",
  ].toLocaleString();

  return useSWR(key, () => dashboardApi.getAdminScopesByUser(filters));
}

export function useAdminUserScopes(userId: string, filters: ScopesByUserFilters) {
  const key = [
    "dashboard:admin:user-scopes",
    userId,
    filters.status ?? "",
    filters.groupBy ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.includeScopes ? "includeScopes:true" : "includeScopes:false",
  ].toLocaleString();

  return useSWR(userId ? key : null, () => dashboardApi.getAdminUserScopes(userId, filters));
}

export function useAdminClientsByUser(filters: ClientsByUserFilters) {
  const key = [
    "dashboard:admin:clients-by-user",
    filters.status ?? "",
    filters.groupBy ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.includeClients ? "includeClients:true" : "includeClients:false",
  ].toLocaleString();

  return useSWR(key, () => dashboardApi.getAdminClientsByUser(filters));
}

export function useAdminUserClients(userId: string, filters: ClientsByUserFilters) {
  const key = [
    "dashboard:admin:user-clients",
    userId,
    filters.status ?? "",
    filters.groupBy ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.includeClients ? "includeClients:true" : "includeClients:false",
  ].toLocaleString();

  return useSWR(userId ? key : null, () => dashboardApi.getAdminUserClients(userId, filters));
}

export function useAdminServicesMetrics(filters: ServicesMetricsFilters) {
  const key = [
    "dashboard:admin:services",
    filters.status ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.serviceCode ?? "",
  ].toLocaleString();

  return useSWR(key, () => dashboardApi.getAdminServicesMetrics(filters));
}

export function useAdminServicesByScope(filters: ServicesByScopeFilters) {
  const key = [
    "dashboard:admin:services:by-scope",
    filters.status ?? "",
    filters.dateFrom ?? "",
    filters.dateTo ?? "",
    filters.tagId ?? "",
    filters.createdById ?? "",
    filters.serviceCode ?? "",
    filters.limit ?? "",
    filters.offset ?? "",
  ].toLocaleString();

  return useSWR(key, () => dashboardApi.getAdminServicesByScope(filters));
}

export function useComercialDashboard() {
  return useSWR("dashboard:comercial", dashboardApi.getComercialMetrics);
}

export function useCredenciamentoDashboard() {
  return useSWR(
    "dashboard:credenciamento",
    dashboardApi.getCredenciamentoMetrics,
  );
}

export function useOperacaoDashboard() {
  return useSWR("dashboard:operacao", dashboardApi.getOperacaoMetrics);
}

export function useUsers(params: ListUsersParams = {}) {
  const key = [
    "users:list",
    params.q ?? "",
    params.tag_id ?? "",
    params.active === undefined ? "" : String(params.active),
    params.include_inactive ? "include_inactive:true" : "include_inactive:false",
  ].toLocaleString();

  return useSWR(key, () => usersApi.listUsers(params));
}

export function useResponsibles() {
  return useSWR("users:responsibles", usersApi.listResponsibles);
}

export function useUserTags(includeInactive = false) {
  const key = ["users:tags", includeInactive ? "include_inactive:true" : "include_inactive:false"].toLocaleString();

  return useSWR(key, () => usersApi.listTags(includeInactive));
}

export function useAdmins() {
  return useSWR("admins:list", usersApi.listAdmins);
}

export function useAdminSettings() {
  return useSWR("organization:settings", organizationSettingsApi.getSettings);
}

export function useOrganizationSettingsByKey(key: string) {
  return useSWR(
    key ? ["organization:settings", key].toLocaleString() : null,
    () => organizationSettingsApi.getSettingsByKey(key),
  );
}

export function usePrepostosLookup(params?: {
  cidade?: string;
  operacao: "IMPORTACAO" | "EXPORTACAO";
}) {
  const cidade = params?.cidade?.trim() ?? "";
  const operacao = params?.operacao ?? "IMPORTACAO";

  return useSWR(
    operacao
      ? ["prepostos:lookup", cidade || "*", operacao].toLocaleString()
      : null,
    () =>
      publicApi.lookupPrepostos({
        cidade,
        operacao,
      }),
  );
}
