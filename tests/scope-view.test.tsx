import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import ViewScope from "@/components/layout/scopes/viewScope";
import { escopoFormDefault } from "@/domain/scope/defaults";
import { collectScopeExportDocument } from "@/lib/scope/export-scope";

const state = vi.hoisted(() => ({
  query: "",
  role: "admin",
  canEdit: undefined as boolean | undefined,
  archived: false,
  partial: false,
  versions: vi.fn((id: string | null) => ({
    data: id
      ? [
          {
            id: "v4",
            version_number: 4,
            created_at: "2026-12-11T02:20:00Z",
            created_by_id: "a1",
          },
          { version_number: 3, published_at: "2026-12-03T18:00:00Z" },
        ]
      : undefined,
  })),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/scope/view/s1",
  useSearchParams: () => new URLSearchParams(state.query),
  useRouter: () => ({ replace: vi.fn(), back: vi.fn() }),
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user: { role: state.role } }),
}));
vi.mock("@/lib/api/hooks/use-dashboards", () => ({
  useOrganizationSettingsByKey: () => ({}),
}));
vi.mock("@/lib/api/hooks/use-scope-api", () => ({
  useScope: () => ({
    data: {
      id: "s1",
      can_edit: state.canEdit,
      client_id: "c1",
      client: {
        razao_social: "Atlas Ltda.",
        nome_resumido: "Atlas",
        cnpj: "11223344000100",
      },
      status: state.archived ? "archived" : "published",
      version: 4,
      draft: state.partial
        ? {}
        : {
            ...escopoFormDefault,
            contatos: [
              ...escopoFormDefault.contatos,
              { email: "compras@example.com" },
              { telefone: "(47) 3333-2222" },
            ],
            operacao: {
              tipos: ["IMPORTACAO"],
              importacao: {
                analistaDA: ["a1"],
                necessidadeDta: "SIM",
                necessidadeDtc: "NAO",
                produtosImportados: "SIM",
              },
            },
            servicos: {
              importacao: {
                freteInternacional: {
                  habilitado: true,
                  modalidade: "CASO_A_CASO",
                  responsavelFrete: "TERCEIRO",
                  prestadoresTerceiros: [
                    { empresa: "Agente", senha: "valor-de-teste" },
                  ],
                },
              },
            },
          },
    },
  }),
  useScopeMetadata: () => ({
    data: { responsaveis: [{ id: "a1", nome: "Ana Lima" }] },
  }),
  useScopeVersions: state.versions,
}));
vi.mock("@/lib/api/hooks/use-scope-attachments", () => ({
  useScopeAttachments: () => ({
    data: {
      enabled: true,
      items: [],
      can_manage: !state.archived && state.role === "admin",
      limits: { extensions: [], max_files: 20, max_batch: 5, max_bytes: 5000 },
    },
  }),
}));

beforeEach(() => {
  state.query = "origem=lista";
  state.archived = false;
  state.partial = false;
  state.role = "admin";
  state.canEdit = undefined;
  state.versions.mockClear();
});
afterEach(cleanup);

describe("Consulta de escopos", () => {
  it("abre o resumo, mantém contatos parciais e consulta versões só ao abrir o histórico", () => {
    render(<ViewScope id="s1" />);
    const summary = within(
      screen.getByRole("region", { name: "Resumo do escopo" }),
    );
    expect(summary.getByText("Ana Lima")).toBeTruthy();
    expect(
      summary.getByText("Contatos (2)").closest("a")?.getAttribute("href"),
    ).toBe("/scope/view/s1?origem=lista&tab=dados-cliente");
    expect(summary.getByText("compras@example.com").getAttribute("href")).toBe(
      "mailto:compras@example.com",
    );
    expect(summary.getByText("(47) 3333-2222").getAttribute("href")).toBe(
      "tel:4733332222",
    );
    expect(
      screen.getByRole("link", { name: "Editar escopo" }).getAttribute("href"),
    ).toBe("/scope/s1?step=SOBRE_EMPRESA");
    expect(
      screen.queryByRole("button", { name: "Adicionar anexos" }),
    ).toBeNull();
    expect(state.versions).not.toHaveBeenCalledWith("s1");
    fireEvent.click(screen.getByRole("button", { name: "Versão 4" }));
    expect(state.versions).toHaveBeenCalledWith("s1");
    const history = within(screen.getByRole("dialog"));
    expect(history.getByText(/10\/12\/2026/)).toBeTruthy();
    expect(history.getByText(/03\/12\/2026/)).toBeTruthy();
    expect(history.getByText("Ana Lima")).toBeTruthy();
  });

  it("permite selecionar vários anexos diretamente na aba, sem abrir um diálogo", () => {
    state.query = "tab=anexos";
    render(<ViewScope id="s1" />);
    const attachments = within(screen.getByRole("region", { name: "Anexos" }));
    const input = attachments.getByLabelText(
      "Selecionar arquivos para anexar",
    ) as HTMLInputElement;
    const open = vi.spyOn(input, "click");
    fireEvent.click(
      attachments.getByRole("button", { name: /Arraste os arquivos/ }),
    );
    expect(open).toHaveBeenCalledTimes(1);
    expect(input.multiple).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(attachments.queryByText("Nenhum anexo adicionado.")).toBeNull();
  });

  it("oferece as mesmas seções diretamente no menu e no seletor, preservando o contexto da consulta", () => {
    render(<ViewScope id="s1" />);
    const nav = within(
      screen.getByRole("navigation", { name: "Seções do escopo" }),
    );
    const links = nav.getAllByRole("link");
    const options = nav.getAllByRole("option") as HTMLOptionElement[];
    expect(links.map((l) => l.textContent?.replace(/\d+$/, ""))).toEqual([
      "Resumo",
      "Dados do cliente",
      "Sobre a empresa",
      "Tributos",
      "Comercial CASCO",
      "Assessoria especial",
      "Seguro internacional",
      "Frete internacional",
      "Despacho aduaneiro",
      "Frete rodoviário",
      "Financeiro",
      "Anexos",
    ]);
    expect(links.map((l) => l.getAttribute("href"))).toEqual(
      options.map((o) => "/scope/view/s1?origem=lista&tab=" + o.value),
    );
  });

  it("destaca respostas por opção sem alterar outros textos ou o conteúdo exportado", () => {
    const { container } = render(<ViewScope id="s1" />);
    const field = (label: string) =>
      container.querySelector('[data-export-label="' + label + '"]')!;
    expect(field("Necessidade de DTA").textContent).toContain("Sim");
    expect(field("Necessidade de DTC").textContent).toContain("Não");
    expect(field("Modalidade").textContent).toContain("Caso a caso");
    expect(field("Produtos importados").textContent).toContain("SIM");
    const data = collectScopeExportDocument(container, "Atlas", "");
    const fields = data.tabs.flatMap((t) =>
      t.sections.flatMap((s) => s.fields),
    );
    expect(fields).toContainEqual({
      label: "Modalidade",
      value: "CASO_A_CASO",
    });
  });

  it("preserva links de serviço e exporta as demais abas uma vez, sem a senha revelada", () => {
    state.query = "tab=frete-internacional";
    const { container } = render(<ViewScope id="s1" />);
    const menu = within(
      screen.getByRole("navigation", { name: "Seções do escopo" }),
    );
    expect(
      menu
        .getByRole("link", { name: "Frete internacional" })
        .getAttribute("aria-current"),
    ).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Revelar senha" }));
    expect(screen.getByText("valor-de-teste")).toBeTruthy();
    const data = collectScopeExportDocument(container, "Atlas", "");
    const fields = data.tabs.flatMap((t) =>
      t.sections.flatMap((s) => s.fields.map((f) => f.value)),
    );
    expect(fields.filter((v) => v === "compras@example.com")).toHaveLength(1);
    expect(fields).toContain("Transferência");
    expect(fields).toContain("Ana Lima");
    expect(JSON.stringify(data)).not.toContain("valor-de-teste");
  });

  it("atualiza Editar conforme a permissão da API, mesmo com perfil antigo na sessão", () => {
    state.role = "operacao";
    state.canEdit = true;
    const view = render(<ViewScope id="s1" />);
    expect(
      screen.getByRole("link", { name: "Editar escopo" }).getAttribute("href"),
    ).toBe("/scope/s1?step=SOBRE_EMPRESA");

    state.role = "comercial";
    state.canEdit = false;
    view.rerender(<ViewScope id="s1" />);
    expect(screen.queryByRole("link", { name: "Editar escopo" })).toBeNull();

    state.canEdit = true;
    state.archived = true;
    view.rerender(<ViewScope id="s1" />);
    expect(screen.queryByRole("link", { name: "Editar escopo" })).toBeNull();
  });

  it.each([
    ["admin", true],
    ["operacao", false],
  ] as const)(
    "permite somente consulta para %s (inativo: %s)",
    (role, archived) => {
      state.archived = archived;
      state.role = role;
      state.partial = true;
      state.query = "tab=desconhecida";
      render(<ViewScope id="s1" />);
      expect(screen.getByRole("heading", { name: "Atlas Ltda." })).toBeTruthy();
      expect(
        screen.getByRole("region", { name: "Resumo do escopo" }).textContent,
      ).toContain("Nenhuma operação cadastrada");
      expect(screen.queryByRole("link", { name: /Editar/ })).toBeNull();
      expect(
        screen.queryByLabelText("Selecionar arquivos para anexar"),
      ).toBeNull();
      expect(screen.getByText("Nenhum anexo adicionado.")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Baixar" })).toBeTruthy();
    },
  );
});
