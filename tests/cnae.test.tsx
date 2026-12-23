import { describe, expect, it } from "vitest";
import { EscopoSchema } from "@/domain/scope/schema";
import { formatCnae, parseCnae, parseCnaeLines } from "@/domain/scope/cnae";

const company = EscopoSchema.shape.sobreEmpresa.shape;

describe("CNAEs do escopo", () => {
  it.each(["46.23-1-09", "46.23-1/09", "4623-1/09", "4623109", "4623 - 1 / 09"])(
    "padroniza %s sem incorporar números da descrição ao código",
    (code) => {
      const input = code + " – Atividade 24 horas";
      expect(company.cnaePrincipal.safeParse(input).success).toBe(true);
      expect(parseCnae(input).value).toBe("4623-1/09 - Atividade 24 horas");
    },
  );

  it("distingue o zero perdido pela BrasilAPI de uma digitação incompleta", () => {
    expect(formatCnae(210101, "Cultivo")).toBe("0210-1/01 - Cultivo");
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

  it("preserva uma lista inválida até a correção da linha indicada", () => {
    const value = "4623109 | Comércio\r\n\r\n123 - Serviços";
    expect(parseCnaeLines(value)).toMatchObject({ value, error: expect.stringContaining("Linha 3:") });
  });
});
