import { cnpj, payments } from "@/components/scope/directory/model";
import type { ScopeDetailResponse } from "@/lib/api/types/scope-api";
import type { EscopoForm } from "@/domain/scope/types";

export function companyOf({ draft, client }: ScopeDetailResponse) {
  const data = draft.sobreEmpresa;
  return {
    name:
      data?.razaoSocial?.trim() ||
      client?.razao_social ||
      "Escopo sem razão social",
    alias: data?.nomeResumido?.trim() || client?.nome_resumido?.trim(),
    document: cnpj(data?.cnpj || client?.cnpj),
  };
}

export function contactsOf(scope: EscopoForm) {
  return (scope.contatos ?? []).filter((c) =>
    [c?.nome, c?.email, c?.telefone, c?.cargoDepartamento].some((v) =>
      v?.trim(),
    ),
  );
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

export function scopeTime(value?: string | null) {
  if (!value) return "Não informado";
  // Os timestamps sem fuso da API são gravados em UTC.
  const time = new Date(
    /(Z|[+-]\d\d:\d\d)$/i.test(value) ? value : value + "Z",
  );
  return Number.isNaN(time.valueOf())
    ? "Não informado"
    : dateFormatter.format(time);
}

export function paymentLabel(value?: string | null) {
  switch (value?.trim().toUpperCase()) {
    case "TRANSFERECIA":
    case "TRANSFERENCIA":
    case "TRANSFERÊNCIA":
      return payments.TRANSFERENCIA;
    case "PIX":
      return payments.PIX;
    case "BOLETO":
      return payments.BOLETO;
    default:
      return payments.unknown;
  }
}

const labels: Record<string, string> = {
  IMPORTACAO: "Importação",
  EXPORTACAO: "Exportação",
  SIMPLES_NACIONAL: "Simples Nacional",
  LUCRO_REAL: "Lucro real",
  LUCRO_PRESUMIDO: "Lucro presumido",
  LUCRO_PRESUMIDO_OU_REAL: "Lucro presumido ou real",
  RADAR_INATIVO: "Inativo",
  RADAR_ILIMITADO: "Ilimitado",
  RADAR_LIMITADO_50K: "Limitado a US$ 50.000 CIF",
  RADAR_LIMITADO_150K: "Limitado a US$ 150.000 CIF",
  AEREO: "Aéreo",
  MARITIMO: "Marítimo",
  RODOVIARIO: "Rodoviário",
};

export function displayLabel(value?: string | null) {
  return value ? (Object.hasOwn(labels, value) ? labels[value] : value) : "";
}
