import type {
  ListScopesParams,
  ListScopesResult,
  PublishResult,
} from "@/data/scope/ScopeRepo";
import type { DeepPartial, EscopoForm } from "@/domain/scope/types";
import type { ScopeMetadataResponse } from "@/lib/api/types/scope-metadata";

export type ScopeStatus = "draft" | "published" | "archived";
export interface ScopeDetailResponse {
  id: string;
  can_edit?: boolean;
  client_id?: string | null;
  client?: { razao_social: string; nome_resumido?: string | null; cnpj: string } | null;
  version?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  last_published_at?: string | null;
  responsible_user?: { id: string; nome: string; setor?: string | null } | null;
  draft: EscopoForm;
  created_by: {
    id: string;
    nome: string;
    email: string;
  };
  status: ScopeStatus;
  archived_from_status?: "draft" | "published" | null;
  archived_at?: string | null;
  archived_by_id?: string | null;
}

export interface CreateScopeResponse {
  id: string;
}

export type ScopeActivityResponse = Pick<ScopeDetailResponse,
  "id" | "status" | "archived_from_status" | "archived_at" | "archived_by_id"
>;

export interface CreateScopeOptions {
  templateId?: string | number;
  clientId?: string;
}

export interface ScopeTemplateSummary {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
}

export interface ScopeTemplateDetailResponse extends ScopeTemplateSummary {
  draft: DeepPartial<EscopoForm>;
}

export interface CreateScopeTemplatePayload {
  name: string;
  description?: string;
  draft: DeepPartial<EscopoForm>;
}

export interface UpdateScopeTemplatePayload extends CreateScopeTemplatePayload {
  id: string;
}

export interface SaveScopeDraftPayload {
  id: string;
  draft: EscopoForm;
}

export type ScopeVersionsResponse = Array<{
  id?: string;
  version_number: number;
  created_at?: string;
  published_at?: string;
  created_by_id?: string;
}>;

export interface ScopeSummaryApi {
  id: string;
  status: ScopeStatus;
  version?: number | null;
  updated_at?: string | null;
  last_published_at?: string | null;
  client_id?: string | null;
  client_cnpj?: string | null;
  client_razao_social?: string | null;
  client_nome_resumido?: string | null;
  responsible_user_id?: string | null;
  responsible_user_nome?: string | null;
  can_view?: boolean;
}

export interface BulkReassignResponsiblePayload {
  old_user_id: string;
  new_user_id: string;
  apply_status?: ScopeStatus[];
  only_active_assignments?: boolean;
  dry_run?: boolean;
}

export interface BulkReassignResponsibleResponse {
  dry_run: boolean;
  affected_scopes: number;
  scope_ids: string[];
}

export type BulkAssignmentGroupBy =
  | "responsavel_comercial"
  | "analista_da"
  | "analista_ae";

export interface BulkAssignmentSummaryItem {
  userId: string;
  userName: string;
  userRole: string;
  userSetor: string;
  totalScopes: number;
}

export interface BulkAssignmentSummaryResponse {
  groupBy: BulkAssignmentGroupBy;
  totalUsers: number;
  totalScopes: number;
  items: BulkAssignmentSummaryItem[];
}

export interface BulkAssignmentScopeItem {
  id: string;
  status: ScopeStatus;
  clientName: string;
  clientCnpj: string;
  updatedAt: string;
}

export interface BulkAssignmentScopesResponse {
  groupBy: BulkAssignmentGroupBy;
  userId: string;
  total: number;
  items: BulkAssignmentScopeItem[];
}

export interface BulkAssignmentUpdatePayload {
  groupBy: BulkAssignmentGroupBy;
  fromUserId: string;
  toUserId: string;
  scopeIds: string[];
}

export interface BulkAssignmentUpdateResponse {
  ok: boolean;
  impactedScopes: number;
  updatedScopeIds: string[];
}

export type BulkScopeUpdateField =
  | "responsavel_comercial"
  | "analista_da_importacao"
  | "analista_ae_importacao"
  | "analista_da_exportacao"
  | "analista_ae_exportacao";

export interface BulkScopeUpdateFieldOption {
  value: BulkScopeUpdateField;
  label: string;
  operation: "IMPORTACAO" | "EXPORTACAO" | null;
  requiredTagCode: string;
}

export interface BulkScopeUpdateOptions {
  fields: BulkScopeUpdateFieldOption[];
}

export interface BulkScopeUserSummary {
  id: string;
  name: string;
}

export interface BulkScopeCandidate {
  id: string;
  status: ScopeStatus;
  version?: number | null;
  clientName?: string | null;
  clientShortName?: string | null;
  clientCnpj?: string | null;
  operations: Array<"IMPORTACAO" | "EXPORTACAO">;
  assignments: Record<BulkScopeUpdateField, BulkScopeUserSummary[]>;
  updatedAt?: string | null;
}

export interface BulkScopeCandidateFilters {
  q?: string;
  commercialUserIds?: string[];
  analystDaUserIds?: string[];
  analystAeUserIds?: string[];
  limit?: number;
  offset?: number;
}

export interface BulkScopeCandidatesResponse {
  items: BulkScopeCandidate[];
  total: number;
  limit: number;
  offset: number;
  filters: BulkScopeCandidateFilters;
}

export interface BulkScopeUpdatePayload {
  field: BulkScopeUpdateField;
  targetUserId: string;
  scopeIds: string[];
  operationId?: string;
}

export interface BulkScopeUpdateChange {
  scopeId: string;
  clientName?: string | null;
  clientCnpj?: string | null;
  fromUsers: BulkScopeUserSummary[];
  toUser: BulkScopeUserSummary;
}

export interface BulkScopeUpdateSkipped {
  scopeId: string;
  clientName?: string | null;
  reason: "not_found_or_forbidden" | "operation_not_enabled" | "already_assigned";
}

export interface BulkScopeUpdatePreview {
  field: BulkScopeUpdateField;
  fieldLabel: string;
  targetUser: BulkScopeUserSummary;
  requestedScopes: number;
  eligibleScopes: number;
  skippedScopes: number;
  changes: BulkScopeUpdateChange[];
  skipped: BulkScopeUpdateSkipped[];
}

export interface BulkScopeUpdateResult {
  ok: boolean;
  field: BulkScopeUpdateField;
  fieldLabel: string;
  targetUser: BulkScopeUserSummary;
  requestedScopes: number;
  impactedScopes: number;
  skippedScopes: number;
  updatedScopeIds: string[];
  skipped: BulkScopeUpdateSkipped[];
  operationId: string;
}

export interface ScopeApiClient {
  createScope(initial?: DeepPartial<EscopoForm>, options?: CreateScopeOptions): Promise<CreateScopeResponse>;
  listScopeTemplates(): Promise<ScopeTemplateSummary[]>;
  getScopeTemplate(templateId: string): Promise<ScopeTemplateDetailResponse>;
  createScopeTemplate(payload?: CreateScopeTemplatePayload): Promise<ScopeTemplateDetailResponse>;
  updateScopeTemplate(payload: UpdateScopeTemplatePayload): Promise<ScopeTemplateDetailResponse>;
  deleteScopeTemplate(templateId: string): Promise<void>;
  listScopes(params: ListScopesParams): Promise<ListScopesResult>;
  countUserAssignments(): Promise<{ type: string; count: number }[]>;
  getScope(id: string): Promise<ScopeDetailResponse>;
  saveScope(payload: SaveScopeDraftPayload): Promise<void>;
  publishScope(id: string): Promise<PublishResult>;
  deleteScope(id: string): Promise<void>;
  deactivateScope(id: string): Promise<ScopeActivityResponse>;
  reactivateScope(id: string): Promise<ScopeActivityResponse>;
  listScopeVersions(id: string): Promise<ScopeVersionsResponse>;
  getMetadata(): Promise<ScopeMetadataResponse>;
  bulkReassignResponsible(
    payload: BulkReassignResponsiblePayload,
  ): Promise<BulkReassignResponsibleResponse>;
  getBulkAssignmentSummary(
    groupBy: BulkAssignmentGroupBy,
  ): Promise<BulkAssignmentSummaryResponse>;
  getBulkAssignmentScopes(
    groupBy: BulkAssignmentGroupBy,
    userId: string,
  ): Promise<BulkAssignmentScopesResponse>;
  updateBulkAssignment(
    payload: BulkAssignmentUpdatePayload,
  ): Promise<BulkAssignmentUpdateResponse>;
  getBulkScopeUpdateOptions(): Promise<BulkScopeUpdateOptions>;
  getBulkScopeCandidates(
    filters: BulkScopeCandidateFilters,
  ): Promise<BulkScopeCandidatesResponse>;
  previewBulkScopeUpdate(
    payload: BulkScopeUpdatePayload,
  ): Promise<BulkScopeUpdatePreview>;
  applyBulkScopeUpdate(
    payload: BulkScopeUpdatePayload,
  ): Promise<BulkScopeUpdateResult>;
}
