import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ClientDetail from "@/components/layout/scopes/viewClient";

const mocks = vi.hoisted(() => ({
  client: vi.fn(),
  scope: vi.fn(),
  role: "admin",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user: { role: mocks.role } }),
}));
vi.mock("@/lib/api/hooks/use-clients-api", () => ({ useClient: mocks.client }));
vi.mock("@/lib/api/hooks/use-scope-api", () => ({ useScope: mocks.scope }));

const client = {
  id: "c1",
  ativo: true,
  cnpj: "11223344000100",
  razao_social: "Atlas Comércio Ltda.",
  nome_resumido: "Atlas",
  regime_tributacao: "LUCRO_REAL",
  scope_id: "s1",
  has_scope: true,
};
const scope = {
  id: "s1",
  client_id: client.id,
  status: "archived",
  version: 3,
  responsible_user: { nome: "Ana Lima" },
  draft: {
    financeiro: { preferencia: "TRANSFERECIA" },
    contatos: [{ nome: " " }, { email: "vendas@example.com" }],
  },
};

beforeEach(() => {
  mocks.role = "admin";
  mocks.client.mockReturnValue({ data: client });
  mocks.scope.mockReturnValue({ data: scope });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Ficha do cliente", () => {
  it("distingue a situação do cliente da do escopo e mantém contatos parciais", () => {
    render(<ClientDetail clientId="c1" />);
    expect(
      screen.getByRole("heading", { name: client.razao_social }),
    ).toBeTruthy();
    expect(screen.getByText("Atlas")).toBeTruthy();
    expect(screen.getByText("Ativo")).toBeTruthy();
    expect(screen.getByText("Inativo")).toBeTruthy();
    expect(screen.getByText("Lucro real")).toBeTruthy();
    expect(screen.getByText("Transferência")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Ver escopo" }).getAttribute("href"),
    ).toBe("/scope/view/s1");
    expect(screen.getByText("Contatos do escopo")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("vendas@example.com").getAttribute("href")).toBe(
      "mailto:vendas@example.com",
    );
  });

  it("não consulta nem divulga dados de um escopo restrito e não oferece criar outro", () => {
    mocks.client.mockReturnValue({ data: { ...client, scope_id: null } });
    render(<ClientDetail clientId="c1" />);
    expect(mocks.scope).toHaveBeenCalledWith(null);
    expect(screen.getByText("Escopo com acesso restrito")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("Ana Lima")).toBeNull();
  });

  it.each(["admin", "comercial", "analista"])(
    "respeita o perfil %s ao iniciar um escopo vinculado",
    (role) => {
      mocks.role = role;
      mocks.client.mockReturnValue({
        data: { ...client, scope_id: null, has_scope: false },
      });
      render(<ClientDetail clientId="c1" />);
      expect(screen.getByText("Cliente sem escopo vinculado.")).toBeTruthy();
      const action = screen.queryByRole("link", { name: "Criar escopo" });
      if (role === "analista") expect(action).toBeNull();
      else expect(action?.getAttribute("href")).toBe("/scope/new?clientId=c1");
    },
  );

  it("mantém o cadastro e seus contatos ativos quando a consulta do escopo falha", () => {
    const mutate = vi.fn();
    mocks.client.mockReturnValue({
      data: {
        ...client,
        contatos: [
          { nome: "Compras", ativo: true, whatsapp: "(41) 3333-2222" },
          { nome: "Antigo", ativo: false },
        ],
      },
    });
    mocks.scope.mockReturnValue({ error: new Error(), mutate });
    render(<ClientDetail clientId="c1" />);
    expect(screen.getByText("Contatos do cliente")).toBeTruthy();
    expect(screen.getByText("(41) 3333-2222").getAttribute("href")).toBe(
      "tel:4133332222",
    );
    expect(screen.queryByText("Antigo")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(mutate).toHaveBeenCalledOnce();
  });

  it("descarta dados de um escopo de outro cliente", () => {
    mocks.scope.mockReturnValue({ data: { ...scope, client_id: "c2" } });
    render(<ClientDetail clientId="c1" />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByText("vendas@example.com")).toBeNull();
    expect(screen.queryByText("Ana Lima")).toBeNull();
  });
});
