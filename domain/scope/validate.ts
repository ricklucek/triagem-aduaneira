import { z, ZodError } from "zod";
import {
  EscopoSchema,
  ExportacaoSchema,
  ImportacaoSchema,
  ServicosExportacaoSchema,
  ServicosImportacaoSchema,
} from "./schema";
import { EscopoForm, EtapaFormulario, ResultadoValidacaoEtapa } from "./types";

function sanitizeByOperationType(data: EscopoForm): EscopoForm {
  const next = structuredClone(data);
  const hasImportacao = next.operacao.tipos.includes("IMPORTACAO");
  const hasExportacao = next.operacao.tipos.includes("EXPORTACAO");

  if (!hasImportacao) {
    next.operacao.importacao = undefined;
    next.servicos.importacao = undefined;
  }

  if (!hasExportacao) {
    next.operacao.exportacao = undefined;
    next.servicos.exportacao = undefined;
  }

  return next;
}

const fieldLabels: Record<string, string> = {
  regimeTributacao: "regime de tributação",
  modalidadeRadar: "modalidade RADAR",
  necessidadeDta: "necessidade de DTA",
  necessidadeDtc: "necessidade de DTC",
  preferencia: "preferência de pagamento",
  modalidade: "modalidade",
  tipoValor: "tipo de valor",
  valor: "valor",
};

function zodErrorToMap(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (result[key]) continue;
    if (issue.code !== "invalid_value" && issue.code !== "invalid_type") {
      result[key] = issue.message;
      continue;
    }
    const field = String(issue.path.at(-1) ?? "");
    if (field === "regime") {
      const tax = String(issue.path.at(-2) ?? "")
        .replaceAll("_", " ")
        .toUpperCase();
      result[key] = `Selecione o regime de ${tax}.`;
      continue;
    }
    const label =
      fieldLabels[field] ??
      field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    result[key] = label
      ? `Revise o campo: ${label}.`
      : "Revise os dados desta etapa.";
  }
  return result;
}

export function validarEtapa(
  etapa: EtapaFormulario,
  data: EscopoForm,
): ResultadoValidacaoEtapa {
  try {
    switch (etapa) {
      case "SOBRE_EMPRESA": {
        const sobreEmpresaSchema = EscopoSchema.shape.sobreEmpresa;
        sobreEmpresaSchema.parse(data.sobreEmpresa);
        return { ok: true, errors: {} };
      }

      case "CONTATOS":
        z.object({ contatos: EscopoSchema.shape.contatos }).parse(data);
        return { ok: true, errors: {} };

      case "OPERACAO":
        if (data.operacao.tipos.length === 0) {
          return {
            ok: false,
            errors: { "operacao.tipos": "Selecione ao menos uma operação" },
          };
        }
        return { ok: true, errors: {} };

      case "IMPORTACAO":
        if (!data.operacao.tipos.includes("IMPORTACAO"))
          return { ok: true, errors: {} };
        if (!data.operacao.importacao) {
          return {
            ok: false,
            errors: {
              "operacao.importacao": "Bloco de importação é obrigatório",
            },
          };
        }
        ImportacaoSchema.parse(data.operacao.importacao);
        return { ok: true, errors: {} };

      case "SERVICOS_IMPORTACAO":
        if (!data.operacao.tipos.includes("IMPORTACAO"))
          return { ok: true, errors: {} };
        if (!data.servicos.importacao) {
          return {
            ok: false,
            errors: {
              "servicos.importacao": "Serviços de importação são obrigatórios",
            },
          };
        }
        ServicosImportacaoSchema.parse(data.servicos.importacao);
        return { ok: true, errors: {} };

      case "EXPORTACAO":
        if (!data.operacao.tipos.includes("EXPORTACAO"))
          return { ok: true, errors: {} };
        if (!data.operacao.exportacao) {
          return {
            ok: false,
            errors: {
              "operacao.exportacao": "Bloco de exportação é obrigatório",
            },
          };
        }
        ExportacaoSchema.parse(data.operacao.exportacao);
        return { ok: true, errors: {} };

      case "SERVICOS_EXPORTACAO":
        if (!data.operacao.tipos.includes("EXPORTACAO"))
          return { ok: true, errors: {} };
        if (!data.servicos.exportacao) {
          return {
            ok: false,
            errors: {
              "servicos.exportacao": "Serviços de exportação são obrigatórios",
            },
          };
        }
        ServicosExportacaoSchema.parse(data.servicos.exportacao);
        return { ok: true, errors: {} };

      case "FINANCEIRO":
        EscopoSchema.shape.financeiro.parse(data.financeiro);
        return { ok: true, errors: {} };

      default:
        return { ok: true, errors: {} };
    }
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, errors: zodErrorToMap(error) };
    }
    throw error;
  }
}

export function validarFormularioCompleto(
  data: EscopoForm,
): ResultadoValidacaoEtapa {
  try {
    EscopoSchema.parse(sanitizeByOperationType(data));
    return { ok: true, errors: {} };
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, errors: zodErrorToMap(error) };
    }
    throw error;
  }
}
