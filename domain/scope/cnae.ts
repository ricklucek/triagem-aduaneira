import type { EscopoForm } from "./types";

export function formatCnaeCode(value: string | number | null | undefined) {
  const rawValue = String(value ?? "").trim();
  const rawDigits = rawValue.replace(/\D/g, "");
  // A BrasilAPI serializa CNAEs iniciados por zero como números. Nesse caso,
  // por exemplo, 0210101 chega ao navegador como 210101.
  const digits =
    rawDigits.length === 6 ? rawDigits.padStart(7, "0") : rawDigits;
  if (digits.length !== 7) return rawValue;
  return `${digits.slice(0, 4)}-${digits.slice(4, 5)}/${digits.slice(5)}`;
}

export function formatCnae(
  code: string | number | null | undefined,
  description: string | null | undefined,
) {
  const formattedCode = formatCnaeCode(code);
  const normalizedDescription = String(description ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!formattedCode) return normalizedDescription;
  if (!normalizedDescription) return formattedCode;
  return `${formattedCode} - ${normalizedDescription}`;
}

// A máscara só se aplica ao prefixo: números na descrição não fazem parte do código.
const CODE = /^(\d{2}\.?\d{2}(?:\s*[-.])?\s*\d(?:\s*[/.-])?\s*\d{2})(?=$|[\s|:–—-])/;
const LETTER = /\p{L}/u;

type CnaeResult = {
  value: string;
  error?: string;
  missingCode?: boolean;
};

export function parseCnae(input: string): CnaeResult {
  const value = input.trim();
  if (!value) return { value, error: "CNAE principal é obrigatório" };
  if (/[\r\n]/.test(value)) {
    return { value, error: "Informe apenas uma atividade no CNAE principal." };
  }

  const code = CODE.exec(value)?.[1];
  if (!code) {
    if (/^\d/.test(value)) {
      return { value, error: "Confira os 7 dígitos do CNAE. Exemplo: 4623-1/09 - Comércio atacadista." };
    }
    if (!LETTER.test(value)) return { value, error: "Informe a descrição da atividade." };
    return { value, missingCode: true };
  }

  const description = value.slice(code.length).trim().replace(/^[-|:–—]\s*/, "");
  if (!LETTER.test(description)) {
    return { value, error: "Acrescente a descrição da atividade após o código." };
  }
  return { value: formatCnae(code, description) };
}

export function parseCnaeLines(input?: string | null): CnaeResult {
  const lines = (input ?? "").split(/\r\n?|\n/);
  const normalized: string[] = [];
  let missingCode = false;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const result = parseCnae(line);
    if (result.error) {
      return { value: input ?? "", error: "Linha " + (index + 1) + ": " + result.error };
    }
    if (result.missingCode) missingCode = true;
    normalized.push(result.value);
  }
  return { value: normalized.join("\n"), missingCode };
}

export function normalizeScopeCnaes(data: EscopoForm): EscopoForm {
  const company = data.sobreEmpresa;
  const cnaePrincipal = parseCnae(company.cnaePrincipal ?? "").value;
  const cnaeSecundario = company.cnaeSecundario == null
    ? company.cnaeSecundario
    : parseCnaeLines(company.cnaeSecundario).value;
  if (cnaePrincipal === company.cnaePrincipal && cnaeSecundario === company.cnaeSecundario) {
    return data;
  }
  return { ...data, sobreEmpresa: { ...company, cnaePrincipal, cnaeSecundario } };
}
