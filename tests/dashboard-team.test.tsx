import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import DashboardRoleView from "@/app/(scopes)/scope/dashboard/role-view";
import { defaults, type Panel } from "@/components/dashboard/preferences";
import { http } from "@/lib/api/config/http";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/api/services/public", () => ({ publicApi: {} }));
vi.mock("@/lib/api/config/http", () => ({ http: { get: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const metrics = "/dashboards/admin/";
const people = [
  {
    userName: "Álvaro Santos",
    userId: "a",
    totalScopes: 6,
    userEmail: "alvaro@example.com",
  },
  {
    userName: "Carla Vieira",
    userId: "b",
    totalScopes: 1,
    userEmail: "cv@example.com",
  },
];
const scopes = Array.from({ length: 6 }, (_, i) => ({
  id: "s" + i,
  clientName: "Empresa " + i,
  clientId: "c" + i,
  clientCnpj: "1234567800010" + i,
  createdAt: "2026-12-01T18:00:00Z",
}));
const directory = scopes.map((s, i) => ({
  ...s,
  client: s.clientName,
  alias: "Apelido " + i,
  date: s.createdAt,
  status: "published",
  linked: true,
}));

type Params = Record<string, unknown>;
function setup(
  panels: Panel[],
  respond: (path: string, params: Params) => unknown,
) {
  vi.mocked(http.get).mockImplementation(
    async (url: string, options?: { params?: Params }) => {
      const data =
        url === "/directory/scopes"
          ? { items: directory }
          : url === "/users/tags"
            ? [{ id: "da", name: "Analistas" }]
            : await respond(url.replace(metrics, ""), options?.params ?? {});
      return { data, status: 200 };
    },
  );
  render(
    <DashboardRoleView
      role="admin"
      cookieName="admin"
      initialPanels={panels}
    />,
  );
}

it("reúne as criações em Última atualização sem misturar perfis ou repetir totais", async () => {
  setup(defaults.admin, (path, params) =>
    path === "metrics"
      ? {
          totalScopes: params.tagId ? 2 : 6,
          monthCreatedScopes: params.tagId ? 1 : 5,
          weekCreatedScopes: params.tagId ? 0 : 3,
        }
      : { items: [] },
  );
  const age = within(
    await screen.findByRole("region", { name: "Atualização dos publicados" }),
  );
  await age.findByText("5");
  expect(age.getByText("3")).toBeTruthy();
  expect(screen.getAllByText("Criados neste mês")).toHaveLength(1);
  expect(screen.queryByText("Escopos publicados")).toBeNull();
  fireEvent.change(screen.getByLabelText("Perfil da equipe"), {
    target: { value: "da" },
  });
  await screen.findByText("2");
  expect(age.getByText("5")).toBeTruthy();
  expect(screen.getByText("1")).toBeTruthy();
  expect(http.get).toHaveBeenCalledWith(metrics + "scopes-by-user", {
    params: expect.objectContaining({ tagId: "da" }),
  });
});

it("mantém a criação semanal disponível mesmo sem os cartões por idade", async () => {
  setup(["weekCreatedScopes"], () => ({ weekCreatedScopes: 13 }));
  expect(await screen.findByText("13")).toBeTruthy();
  expect(screen.queryByText("Criados neste mês")).toBeNull();
  expect(http.get).toHaveBeenCalledTimes(2);
});

it("busca pelo usuário e pelo nome resumido em toda a carteira, inclusive após a primeira página", async () => {
  setup(["scopesBySector"], (path, params) =>
    path === "scopes-by-user"
      ? { items: people }
      : path === "users/a/scopes"
        ? {
            items: params.offset ? scopes.slice(5) : scopes.slice(0, 5),
            offset: params.offset,
            total: 6,
          }
        : {
            items: [{ id: "s7", clientName: "Outro cliente" }],
            offset: 0,
            total: 1,
          },
  );
  await screen.findByText("Empresa 0");
  fireEvent.click(screen.getByLabelText("Próxima página da carteira"));
  expect(screen.getByText("Empresa 5")).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Buscar na carteira/), {
    target: { value: "apelido 3" },
  });
  expect(
    screen.getByRole("link", { name: /^Empresa 3/ }).getAttribute("href"),
  ).toBe("/scope/view/s3");
  expect(screen.queryByText("Empresa 5")).toBeNull();
  fireEvent.change(screen.getByLabelText("Buscar pessoa na equipe"), {
    target: { value: "cv@" },
  });
  await screen.findByText("Outro cliente");
  expect(screen.queryByText("Empresa 3")).toBeNull();
  expect(screen.queryByText("Álvaro Santos")).toBeNull();
});

it("ignora uma resposta atrasada quando muda a pessoa selecionada", async () => {
  let complete!: (value: unknown) => void;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  setup(["scopesBySector"], (path) =>
    path === "scopes-by-user"
      ? { items: people }
      : path === "users/a/scopes"
        ? pending
        : {
            items: [{ id: "b", clientName: "Carteira B" }],
            offset: 0,
            total: 1,
          },
  );
  fireEvent.click(await screen.findByText("Carla Vieira"));
  await screen.findByText("Carteira B");
  await act(async () => complete({ items: scopes, offset: 0, total: 6 }));
  expect(screen.queryByText("Empresa 0")).toBeNull();
  expect(screen.getByText("Carteira B")).toBeTruthy();
});

it("filtra o vínculo de analista e liga cada cliente ao escopo publicado correspondente", async () => {
  setup(["clientsBySector"], (path, params) =>
    path === "clients-by-user"
      ? { items: [{ ...people[0], totalClients: 2 }] }
      : {
          items: [
            { id: "c2", razao_social: "Cais", cnpj: "12345678000167" },
            { id: "c9", razao_social: "Norte" },
          ],
          offset: 0,
          total: 2,
          groupBy: params.groupBy,
        },
  );
  await screen.findByText("Cais");
  fireEvent.change(screen.getByLabelText("Vínculo com o escopo"), {
    target: { value: "analista_ae" },
  });
  await screen.findByText("Norte");
  expect(http.get).toHaveBeenCalledWith(metrics + "users/a/clients", {
    params: expect.objectContaining({ groupBy: "analista_ae" }),
  });
  expect(screen.queryByLabelText("Ver escopo de Norte")).toBeNull();
  fireEvent.change(screen.getByLabelText(/Buscar na carteira/), {
    target: { value: "12.345.678/0001-67" },
  });
  expect(screen.queryByText("Norte")).toBeNull();
  expect(screen.getByLabelText("Ver escopo de Cais").getAttribute("href")).toBe(
    "/scope/view/s2",
  );
  expect(screen.getByRole("link", { name: /^Cais/ }).getAttribute("href")).toBe(
    "/scope/clients/c2",
  );
});

it("mostra o percentual de presença retornado pela API e separa as operações", async () => {
  setup(["services"], () => ({
    items: [
      {
        serviceCatalogId: "d",
        serviceName: "Despacho - Importação",
        operationType: "IMPORTACAO",
        totalScopes: 358,
        occurrencesPercentage: 93.72,
      },
      {
        serviceCatalogId: "f",
        serviceName: "Frete - Exportação",
        operationType: "EXPORTACAO",
        totalScopes: 5,
        occurrencesPercentage: 1.31,
      },
      {
        serviceCatalogId: "s",
        serviceName: "Seguro",
        operationType: "AMBOS",
        totalScopes: 10,
        occurrencesPercentage: 2.62,
      },
    ],
  }));
  await screen.findByText("93,72%");
  expect(screen.queryByText("Frete")).toBeNull();
  fireEvent.click(screen.getByText("Exportação"));
  expect(screen.getByText("1,31%")).toBeTruthy();
  expect(screen.getByText(/Seguro/)).toBeTruthy();
  expect(screen.queryByText("Despacho")).toBeNull();
});
