import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { GlobalSearch } from "@/components/dashboard/GlobalSearch";
import { http } from "@/lib/api/config/http";

const auth = vi.hoisted(() => ({
  user: { id: "me", role: "operacao" },
  push: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: auth.push }) }));
vi.mock("@/lib/auth/session-storage", () => ({ useAuthSession: () => auth }));
vi.mock("@/lib/api/config/http", () => ({ http: { get: vi.fn() } }));
beforeEach(() => {
  auth.user.role = "operacao";
  vi.clearAllMocks();
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });

  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({
        data:
          url === "/users"
            ? [
                {
                  id: "u1",
                  nome: "Júlia Souza",
                  email: "julia@example.com",
                  ativo: true,
                },
              ]
            : {
                items: [
                  {
                    id: url === "/directory/clients" ? "client-id" : "scope-id",
                    client: "Comércio Exterior",
                    alias: "Aéreo",
                    cnpj: "11223344000100",
                    status: "published",
                  },
                ],
              },
      }) as Awaited<ReturnType<typeof http.get>>,
  );
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

it("consulta só os diretórios permitidos, distinguindo escopo e cliente mesmo com nome e CNPJ iguais", async () => {
  render(<GlobalSearch />);
  fireEvent.keyDown(document, { key: "k", ctrlKey: true });
  const field = screen.getByRole("combobox");
  expect(http.get).not.toHaveBeenCalled();
  expect(screen.queryByText("Usuários")).toBeNull();
  fireEvent.change(field, { target: { value: "aereo" } });
  await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(2));
  fireEvent.change(field, { target: { value: "11.223.344/0001-00" } });
  expect(screen.getAllByRole("option")).toHaveLength(2);
  expect(
    vi
      .mocked(http.get)
      .mock.calls.map(([url]) => url)
      .sort(),
  ).toEqual(["/directory/clients", "/directory/scopes"]);
  fireEvent.keyDown(field, { key: "ArrowDown" });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(auth.push).toHaveBeenCalledWith("/scope/view/scope-id");
});

it("abre o usuário certo pelo id e permite buscar as preferências de perfil", async () => {
  auth.user.role = "admin";
  render(<GlobalSearch />);
  fireEvent.click(screen.getByRole("button", { name: "Pesquisa global" }));
  const field = screen.getByRole("combobox");
  fireEvent.change(field, { target: { value: "tema" } });
  expect(screen.getByText("Minha conta")).toBeTruthy();
  fireEvent.change(field, { target: { value: "julia" } });
  fireEvent.click(await screen.findByRole("option", { name: /Júlia Souza/ }));
  expect(auth.push).toHaveBeenCalledWith("/settings/users?userId=u1");
});
