import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { PrepostosManager } from "@/components/settings/prepostos-manager";
import { http } from "@/lib/api/config/http";

const user = vi.hoisted(() => ({ id: "u1", role: "admin" }));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user }),
}));
vi.mock("@/lib/api/config/http", () => ({
  http: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
const credential = {
  id: "c",
  nome: "Júlia Lima",
  ativo: true,
  cpf: "12345678901",
  categoria: "DESPACHANTE",
  registro_rfb: "RF123",
};
const linked = {
  id: "c",
  nome: credential.nome,
  localidade_ids: ["pr", "sc"],
  cpf_mascarado: "***.456.789-**",
};
const pr = {
  id: "pr",
  cidade: "Paranaguá",
  uf: "PR",
  atende_importacao: true,
  valor_importacao: 50,
  moeda: "BRL",
  tarifas: [],
};
const sc = {
  id: "sc",
  cidade: "Itajaí",
  uf: "SC",
  atende_exportacao: true,
  tarifas: [
    {
      id: "t",
      operacao: "EXPORTACAO",
      codigo: "ESPECIAL",
      ativo: true,
      valor: 0,
      moeda: "BRL",
    },
  ],
};
const porto = {
  id: "p",
  nome: "Porto",
  ativo: true,
  localidades: [pr, sc],
  contatos: [],
  credenciados: [linked],
};
const other = {
  id: "o",
  nome: "Segundo",
  ativo: false,
  localidades: [{ ...pr, id: "sp", cidade: "Santos", uf: "SP" }],
  contatos: [],
  credenciados: [{ ...linked, localidade_ids: ["sp"] }],
};
const empty = {
  id: "e",
  nome: "Sem local",
  ativo: true,
  localidades: [],
  contatos: [],
  credenciados: [],
};
beforeEach(() => {
  user.role = "admin";
  vi.resetAllMocks();
  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({
        data:
          url === "/prepostos"
            ? { items: [porto, other, empty] }
            : url === "/prepostos/credenciados"
              ? { items: [credential] }
              : porto,
      }) as Awaited<ReturnType<typeof http.get>>,
  );
});
afterEach(cleanup);
const btn = (name: string) => screen.getByRole("button", { name });
async function open() {
  render(<PrepostosManager />);
  await screen.findByText("Porto");
}
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

it("restringe o catálogo administrativo antes de buscar contatos ou CPFs", () => {
  user.role = "comercial";
  render(<PrepostosManager />);
  expect(screen.getByText(/restrito/)).toBeTruthy();
  expect(http.get).not.toHaveBeenCalled();
});

it("combina UF, operação e busca na mesma localidade e conta credenciados distintos", async () => {
  await open();
  const summary = screen.getByRole("region", { name: "Totais da seleção" });
  expect(summary.textContent).toContain("Credenciados vinculados1");
  change("Filtrar por UF", "PR");
  change("Filtrar por operação", "EXPORTACAO");
  expect(screen.getByText(/Nenhum preposto encontrado/)).toBeTruthy();
  change("Filtrar por UF", "SC");
  change("Buscar prepostos", "paranagua");
  expect(screen.getByText(/Nenhum preposto encontrado/)).toBeTruthy();
  change("Buscar prepostos", "itajai");
  expect(screen.getByText("Itajaí / SC")).toBeTruthy();
  expect(summary.textContent).toContain("Localidades1Tarifas1");
  change("Buscar prepostos", "julia");
  expect(screen.getByText("Porto")).toBeTruthy();
  change("Filtrar por status", "inactive");
  expect(screen.queryByText("Porto")).toBeNull();
  fireEvent.click(btn("Limpar filtros"));
  expect(screen.getByText("Sem local")).toBeTruthy();
  expect(http.get).toHaveBeenCalledTimes(1);
});
it("abre a localidade filtrada primeiro sem ocultar os demais atendimentos do cadastro", async () => {
  await open();
  change("Buscar prepostos", "especial");
  fireEvent.click(btn("Tarifas de Porto"));
  const articles = await screen.findAllByRole("article");
  expect(within(articles[0]).getByText("Itajaí / SC")).toBeTruthy();
  expect(within(articles[0]).getByText(/R\$\s*0,00/)).toBeTruthy();
  expect(within(articles[1]).getByText(/R\$\s*50,00/)).toBeTruthy();
  fireEvent.click(
    within(articles[0]).getByRole("button", { name: "Desvincular Júlia Lima" }),
  );
  fireEvent.click(btn("Cancelar"));
  expect(http.delete).not.toHaveBeenCalled();
  fireEvent.click(
    within(articles[0]).getByRole("button", { name: "Desvincular Júlia Lima" }),
  );
  fireEvent.click(btn("Desvincular"));
  await waitFor(() =>
    expect(http.delete).toHaveBeenCalledWith(
      "/prepostos/p/localidades/sc/credenciados/c",
    ),
  );
  await waitFor(() =>
    expect(screen.queryByText("Desvincular Júlia Lima?")).toBeNull(),
  );
});
it("distingue a inativação global e não exibe CPF completo na lista", async () => {
  await open();
  fireEvent.click(btn("Credenciados"));
  await screen.findByText(credential.nome);
  expect(document.body.textContent).not.toContain(credential.cpf);
  change("Buscar credenciados", "rf123");
  fireEvent.click(btn("Inativar Júlia Lima"));
  expect(screen.getByText(/em todas as localidades/)).toBeTruthy();
  expect(http.delete).not.toHaveBeenCalled();
  fireEvent.click(btn("Inativar"));
  await waitFor(() =>
    expect(http.delete).toHaveBeenCalledWith("/prepostos/credenciados/c"),
  );
  await waitFor(() =>
    expect(screen.queryByText("Inativar Júlia Lima?")).toBeNull(),
  );
});
it("mantém o formulário ao trocar de aba e conserva a seleção da lista ao salvar", async () => {
  await open();
  change("Filtrar por UF", "PR");
  vi.mocked(http.patch).mockResolvedValue({
    data: { ...porto, nome: "Porto Sul" },
  } as Awaited<ReturnType<typeof http.patch>>);
  fireEvent.click(btn("Abrir Porto"));
  change("Nome *", "Porto Sul");
  fireEvent.click(screen.getByRole("tab", { name: "Contatos" }));
  fireEvent.click(screen.getByRole("tab", { name: "Dados gerais" }));
  fireEvent.click(btn("Salvar dados gerais"));
  await screen.findByText("Porto Sul");
  expect(http.patch).toHaveBeenCalledWith(
    "/prepostos/p",
    expect.objectContaining({ nome: "Porto Sul", ativo: true }),
  );
  expect(
    (screen.getByLabelText("Filtrar por UF") as HTMLSelectElement).value,
  ).toBe("PR");
});
it("cria o preposto antes de liberar as demais abas", async () => {
  await open();
  vi.mocked(http.post).mockResolvedValue({ data: porto } as Awaited<
    ReturnType<typeof http.post>
  >);
  fireEvent.click(btn("Novo preposto"));
  const contacts = screen.getByRole("tab", { name: "Contatos" });
  expect(contacts.hasAttribute("disabled")).toBe(true);
  change("Nome *", "Porto");
  fireEvent.click(btn("Criar e continuar"));
  await screen.findByText("Salvar dados gerais");
  expect(http.post).toHaveBeenCalledWith(
    "/prepostos",
    expect.objectContaining({ nome: "Porto", ativo: true }),
  );
  expect(contacts.hasAttribute("disabled")).toBe(false);
});
