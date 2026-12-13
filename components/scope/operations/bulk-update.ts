import { scopeApi } from "@/lib/api/services/scopes";
import type {
  BulkScopeUpdatePreview,
  BulkScopeUpdateSkipped,
  ScopeStatus,
} from "@/lib/api/types/scope-api";

export const MAX_SELECTION = 500;
const BATCH_SIZE = 50;

export type BulkRow = {
  id: string;
  client: string;
  alias?: string | null;
  cnpj?: string | null;
  status?: ScopeStatus;
};

export function exclusion(row: BulkRow) {
  switch (row.status) {
    case "published":
      return null;
    case "draft":
      return "Rascunho";
    case "archived":
      return "Inativo";
    default:
      return "Escopo indisponível";
  }
}

export function skipReason(skip: BulkScopeUpdateSkipped) {
  switch (skip.reason) {
    case "operation_not_enabled":
      return "Operação não habilitada";
    case "already_assigned":
      return "Já possui essa atribuição";
    default:
      return "Escopo indisponível ou sem permissão";
  }
}

export type Outcome = {
  updated: string[];
  skipped: BulkScopeUpdateSkipped[];
  uncertain: string[];
  pending: string[];
  error?: string;
};

export async function applyPreview(
  preview: BulkScopeUpdatePreview,
  progress: (count: number) => void,
): Promise<Outcome> {
  const ids = preview.changes.map((change) => change.scopeId);
  const updated: string[] = [];
  const skipped = [...preview.skipped];
  const operationId = crypto.randomUUID();
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const scopeIds = ids.slice(start, start + BATCH_SIZE);
    try {
      const result = await scopeApi.applyBulkScopeUpdate({
        field: preview.field,
        targetUserId: preview.targetUser.id,
        scopeIds,
        operationId,
      });
      if (!result.ok) throw new Error("A API não confirmou a alteração.");
      updated.push(...result.updatedScopeIds);
      skipped.push(...result.skipped);
    } catch (error) {
      // Se a resposta se perder, não sabemos se o servidor gravou este lote.
      return {
        updated,
        skipped,
        uncertain: scopeIds,
        pending: ids.slice(start + BATCH_SIZE),
        error:
          error instanceof Error
            ? error.message
            : "Falha ao aplicar a alteração.",
      };
    }
    progress(start + scopeIds.length);
  }
  return { updated, skipped, uncertain: [], pending: [] };
}
