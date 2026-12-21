import React from "react";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Directory from "@/components/scope/directory/directory";
import { PanelDrawer } from "@/components/scope/directory/panels";
import { http } from "@/lib/api/config/http";
import {
  initialLayout,
  initialPreferences,
  matches,
  results,
  toggleCard,
  type RecordRow,
} from "@/components/scope/directory/model";
import { buildReport } from "@/components/scope/directory/report";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
const user = vi.hoisted(() => ({ id: "me", role: "comercial" }));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user }),
}));
vi.mock("@/lib/api/config/http", () => ({
  http: { get: vi.fn(), put: vi.fn() },
}));
afterEach(() => {
  cleanup();
  user.role = "comercial";
});
const day = "2026-12-13";
const record: RecordRow = {
  id: "s1",
  client: "Exemplo Ltda",
  alias: "Operações de distribuição — equipe sul",
  cnpj: "01AB3456000178",
  scopeId: "s1",
  linked: true,
  status: "published",
  payment: "TRANSFERENCIA",
  date: "2026-06-14T02:59:59Z",
};

it.each(["scopes", "mine", "clients"] as const)(
  "oferece edição sem conceder criação ou exclusão em %s",
  async (area) => {
    user.role = "operacao";
    const items = [{ ...record, canEdit: true }];
    vi.mocked(http.get).mockImplementation(
      async (url: string) =>
        ({ data: url.endsWith("/preferences") ? null : { items } }) as Awaited<
          ReturnType<typeof http.get>
        >,
    );
    render(<Directory area={area} />);
    const trigger = await screen.findByRole("button", {
      name: "Ações de Exemplo Ltda",
    });
    expect(screen.queryByText("Novo escopo")).toBeNull();
    fireEvent.keyDown(trigger, { key: "Enter" });
    const edit = await screen.findByRole("menuitem", { name: "Editar escopo" });
    expect(edit.getAttribute("href")).toBe("/scope/s1?step=SOBRE_EMPRESA");
    expect(screen.queryByText("Excluir escopo")).toBeNull();
    expect(screen.queryByText("Inativar")).toBeNull();
  },
);

it("distingue cliente sem escopo de vínculo restrito e abre o cadastro pelo nome resumido", async () => {
  const items = [
    {
      ...record,
      id: "c1",
      linked: false,
      scopeId: undefined,
      status: undefined,
    },
    { id: "c2", client: "Restrito", linked: true, date: null },
  ];
  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({ data: url.endsWith("/preferences") ? null : { items } }) as Awaited<
        ReturnType<typeof http.get>
      >,
  );
  render(<Directory area="clients" />);
  const card = await screen.findByRole("button", {
    name: /Clientes sem escopo 1/,
  });
  expect(screen.getByText("Acesso restrito")).toBeTruthy();
  fireEvent.click(card);
  expect(screen.queryByText("Restrito")).toBeNull();
  const input = screen.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "distribuicao" } });
  const link = screen.getByText(record.alias!).closest("a")!;
  expect(link.getAttribute("href")).toBe("/scope/clients/c1");
  expect(link.textContent).toBe(
    record.client + record.alias + "01.AB3.456/0001-78",
  );
  fireEvent.change(input, { target: { value: "01.ab3.456/0001-78" } });
  expect(screen.getByText(record.client)).toBeTruthy();
  fireEvent.change(input, { target: { value: "inexistente" } });
  expect(screen.queryByText(record.client)).toBeNull();
});

it("aplica o limite inclusivo em São Paulo, inclusive no fim do mês e em ano bissexto", () => {
  expect(matches(record, { age: "6" }, day)).toBe(true);
  expect(
    matches({ ...record, date: "2026-06-14T03:00:00Z" }, { age: "6" }, day),
  ).toBe(false);
  expect(
    matches(
      { ...record, date: "2024-02-29T16:00:00Z" },
      { age: "6" },
      "2024-08-31",
    ),
  ).toBe(true);
  expect(
    matches(
      { ...record, date: "2024-03-01T16:00:00Z" },
      { age: "6" },
      "2024-08-31",
    ),
  ).toBe(false);
  expect(
    matches({ ...record, date: "2025-12-13T16:00:00Z" }, { age: "12" }, day),
  ).toBe(true);
  expect(matches({ ...record, date: null }, { age: "12" }, day)).toBe(false);
});

it("combina os papéis de Meus escopos e mantém a busca ao voltar ao total", () => {
  const filters = toggleCard(
    "assigned",
    { q: "exemplo", mine: ["created"] },
    "mine",
  );
  expect(matches({ ...record, mine: ["assigned"] }, filters, day)).toBe(false);
  expect(
    matches({ ...record, mine: ["assigned", "created"] }, filters, day),
  ).toBe(true);
  expect(toggleCard("total", filters, "mine")).toEqual({ q: "exemplo" });
});

it("personaliza os indicadores e a visão de entrada sem expor inativos ao comercial", async () => {
  const prefs = initialPreferences("scopes", false);
  const layout = initialLayout("scopes", prefs);
  prefs.views = [
    { ...layout, id: "old", name: "Antigos", filters: { age: "6" } },
  ];
  const save = vi.fn(async () => {});
  const dismiss = vi.fn();
  render(
    <PanelDrawer
      area="scopes"
      admin={false}
      panel="settings"
      preferences={prefs}
      layout={layout}
      rows={[record]}
      filtered={[record]}
      selected={[]}
      onLayout={vi.fn()}
      onDismiss={dismiss}
      onSave={save}
    />,
  );
  expect(screen.queryByLabelText("Inativos")).toBeNull();
  fireEvent.click(screen.getByLabelText("Sem atualização há 6 meses"));
  fireEvent.click(screen.getByLabelText("Sem atualização há 12 meses"));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "old" } });
  fireEvent.click(screen.getByLabelText("Renomear visão: Antigos"));
  fireEvent.change(screen.getByLabelText("Novo nome da visão"), {
    target: { value: "Revisar" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  await vi.waitFor(() => expect(dismiss).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledWith({
    ...prefs,
    cards: [...prefs.cards, "six", "year"],
    views: [{ ...prefs.views[0], name: "Revisar" }],
    defaultId: "old",
  });
});

it("restaura a visão inicial e exporta todas as páginas filtradas em XLSX, separando os nomes e preservando o CNPJ", async () => {
  const prefs = initialPreferences("scopes", false);
  prefs.defaultId = "transfer";
  prefs.views = [
    {
      ...initialLayout("scopes", prefs),
      id: "transfer",
      name: "Transferências",
      columns: ["client", "payment", "date"],
      filters: { payment: "TRANSFERENCIA" },
    },
  ];
  const layout = initialLayout("scopes", prefs);
  const all = Array.from({ length: 23 }, (_, i) => ({
    ...record,
    id: String(i),
  }));
  const filtered = results(
    [...all, { ...record, id: "other", payment: "PIX" }],
    layout,
    day,
  );
  const bytes = await buildReport("scopes", filtered, layout.columns);
  const ExcelJS = await import("exceljs");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet = book.worksheets[0];
  expect(sheet.rowCount).toBe(24);
  expect(sheet.getRow(1).values).toEqual([
    undefined,
    "Razão social",
    "Nome resumido",
    "CNPJ",
    "Pagamento",
    "Atualizado em",
  ]);
  expect(sheet.getRow(24).values).toEqual([
    undefined,
    record.client,
    record.alias,
    "01.AB3.456/0001-78",
    "Transferência",
    new Date("2026-06-13T00:00:00Z"),
  ]);
});
