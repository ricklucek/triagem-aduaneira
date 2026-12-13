import type { AuditEvent, AuditEventFilters } from "@/lib/api/types/audit-api";
import { localDay } from "@/components/scope/directory/model";
import { scopeTime } from "@/components/layout/scopes/view/scope-display";

export const PAGE_SIZE = 30;

const actionLabels: Record<string, string> = {
  "scope.created": "Escopo criado",
  "scope.updated": "Escopo atualizado",
  "scope.published": "Escopo publicado",
  "scope.deactivated": "Escopo inativado",
  "scope.reactivated": "Escopo reativado",
  "scope.deleted": "Escopo excluído",
  "scope.attachment_uploaded": "Anexo adicionado",
  "scope.attachment_deleted": "Anexo removido",
  "scope.bulk_updated": "Alteração em massa",
  "scope.reversed": "Reversão de escopo",
  "user.created": "Usuário criado",
  "user.updated": "Usuário atualizado",
  "user.activated": "Usuário reativado",
  "user.deactivated": "Usuário inativado",
  "user_tag.created": "Tag criada",
  "user_tag.updated": "Tag atualizada",
};

const fieldLabels: Record<string, string> = {
  value: "Dados do registro",
  size_bytes: "Tamanho do arquivo",
  content_type: "Tipo do arquivo",
  uploaded_at: "Data do envio",
  uploaded_by: "Enviado por",
  status: "Status",
  archivedFromStatus: "Estado antes da inativação",
  archivedAt: "Data da inativação",
  archivedById: "Responsável pela inativação",
  clientName: "Razão social",
  clientShortName: "Nome resumido",
  clientCnpj: "CNPJ",
  sobreEmpresa: "Sobre a empresa",
  razaoSocial: "Razão social",
  nomeResumido: "Nome resumido",
  cnpj: "CNPJ",
  financeiro: "Financeiro",
  preferencia: "Preferência de pagamento",
  operacao: "Operação",
  servicos: "Serviços",
  importacao: "Importação",
  exportacao: "Exportação",
  contatos: "Contatos",
  draft: "Rascunho",
  publishedSnapshot: "Versão publicada",
  responsibleUserId: "Responsável comercial",
  clientId: "Cliente",
  version: "Versão",
  lastPublishedAt: "Última publicação",
  name: "Nome",
  email: "E-mail",
  role: "Nível de acesso",
  department: "Setor",
  active: "Ativo",
  tags: "Tags",
  credentialsChanged: "Credenciais alteradas",
};

export function actionLabel(action: string) {
  return Object.hasOwn(actionLabels, action) ? actionLabels[action] : action;
}

export function moduleLabel(module: string) {
  return module === "scopes"
    ? "Escopos"
    : module === "users"
      ? "Usuários"
      : module;
}

export function fieldLabel(path: string) {
  return path
    .split(".")
    .map((key) =>
      Object.hasOwn(fieldLabels, key)
        ? fieldLabels[key]
        : key
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replaceAll("_", " ")
            .replace(/^./, (c) => c.toUpperCase()),
    )
    .join(" › ");
}

export function changeValue(
  source: Record<string, unknown> | undefined | null,
  path: string,
) {
  const value =
    path === "value"
      ? source
      : path
          .split(".")
          .reduce<unknown>(
            (obj, key) =>
              obj && typeof obj === "object" && Object.hasOwn(obj, key)
                ? (obj as Record<string, unknown>)[key]
                : undefined,
            source,
          );
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  if (
    typeof value === "string" &&
    /^(archivedAt|lastPublishedAt|uploaded_at)$/.test(path)
  )
    return scopeTime(value);
  return String(value);
}

export function groupByDay(events: AuditEvent[]) {
  const days = new Map<string, AuditEvent[]>();
  for (const event of events) {
    const day = localDay(event.createdAt);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(event);
  }
  return Array.from(days);
}

export function recentDays(count: number) {
  const dateTo = localDay(new Date().toISOString());
  const from = new Date(dateTo + "T00:00:00Z");
  from.setUTCDate(from.getUTCDate() - count + 1);
  return { dateFrom: from.toISOString().slice(0, 10), dateTo };
}

// A API filtra timestamps UTC. O histórico da plataforma começa em 2026 (Brasília, UTC-3).
export function queryFilters(filters: AuditEventFilters) {
  const { dateFrom, dateTo } = filters;
  return {
    ...filters,
    dateFrom: dateFrom
      ? new Date(dateFrom + "T00:00:00-03:00").toISOString()
      : undefined,
    dateTo: dateTo
      ? new Date(dateTo + "T23:59:59-03:00")
          .toISOString()
          .replace(".000Z", ".999999Z")
      : undefined,
  };
}
