import { describe, expect, it } from "vitest";
import { EscopoSchema } from "@/domain/scope/schema";
import { formatCnae, checkCnaeLines } from "@/domain/scope/cnae";

const company = EscopoSchema.shape.sobreEmpresa.shape;

describe("CNAEs do escopo", () => {
  it.each(["46.23-1-09", "46.23-1/09", "4623-1/09", "4623109", "4623 - 1 / 09"])(
    "aceita %s nos dois campos sem alterar a máscara nem os números da descrição",
    (code) => {
      const input = code + " – Atividade 24 horas";
      expect(company.cnaePrincipal.parse(input)).toBe(input);
      expect(company.cnaeSecundario.parse(input)).toBe(input);
    },
  );

  it("distingue o zero perdido pela BrasilAPI de uma digitação incompleta", () => {
    expect(formatCnae(210101, "Cultivo")).toBe("02.10-1-01 - Cultivo");
    expect(company.cnaePrincipal.safeParse("210101 - Cultivo").success).toBe(false);
  });

  it("mantém o principal obrigatório e os secundários opcionais", () => {
    for (const value of [" ", "---", "4623-1/09", "46231099 - Comércio"]) {
      expect(company.cnaePrincipal.safeParse(value).success).toBe(false);
    }
    for (const value of [null, undefined, "  \n"]) {
      expect(company.cnaeSecundario.safeParse(value).success).toBe(true);
    }
  });

  it("conta linhas em branco ao indicar o CNAE incompleto", () => {
    const value = "4623109 | Comércio\r\n\r\n123 - Serviços";
    expect(checkCnaeLines(value).error).toContain("Linha 3:");
  });
});
