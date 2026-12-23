export function formatCnaeCode(value: string | number | null | undefined) {
  const rawValue = String(value ?? "").trim();
  const rawDigits = rawValue.replace(/\D/g, "");
  // A BrasilAPI serializa CNAEs iniciados por zero como números. Nesse caso,
  // por exemplo, 0210101 chega ao navegador como 210101.
  const digits =
    rawDigits.length === 6 ? rawDigits.padStart(7, "0") : rawDigits;
  if (digits.length !== 7) return rawValue;
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}-${digits[4]}-${digits.slice(5)}`;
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

// Apenas para validar o prefixo digitado. A máscara do cartão acima é usada no
// preenchimento automático; o editor não reescreve o que o operador informou.
const CODE = /^(\d{2}\.?\d{2}(?:\s*[-.])?\s*\d(?:\s*[/.-])?\s*\d{2})(?=$|[\s|:–—-])/;
const LETTER = /\p{L}/u;

type CnaeResult = {
  error?: string;
  missingCode?: boolean;
};

export function checkCnae(input: string): CnaeResult {
  const value = input.trim();
  if (!value) return { error: "CNAE principal é obrigatório" };
  if (/[\r\n]/.test(value)) {
    return { error: "Informe apenas uma atividade no CNAE principal." };
  }

  const code = CODE.exec(value)?.[1];
  if (!code) {
    if (/^\d/.test(value)) {
      return { error: "Confira os 7 dígitos do CNAE. Exemplo: 46.23-1-09 - Comércio atacadista." };
    }
    if (!LETTER.test(value)) return { error: "Informe a descrição da atividade." };
    return { missingCode: true };
  }

  const description = value.slice(code.length).trim().replace(/^[-|:–—]\s*/, "");
  if (!LETTER.test(description)) {
    return { error: "Acrescente a descrição da atividade após o código." };
  }
  return {};
}

export function checkCnaeLines(input?: string | null): CnaeResult {
  const lines = (input ?? "").split(/\r\n?|\n/);
  let missingCode = false;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const result = checkCnae(line);
    if (result.error) {
      return { error: "Linha " + (index + 1) + ": " + result.error };
    }
    if (result.missingCode) missingCode = true;
  }
  return { missingCode };
}
