import type { AdminSettingsResponse } from "@/lib/api/types/scope-metadata";

export interface OrganizationMeResponse {
  organization: {
    id: string;
    nome: string;
    slug: string;
    cnpj: string | null;
    email: string | null;
    telefone: string | null;
    ativo: boolean;
  };
  fixedInfo: AdminSettingsResponse;
}

export type OrganizationSettingsResponse = AdminSettingsResponse;

export type UpdateOrganizationSettingsPayload = AdminSettingsResponse;
