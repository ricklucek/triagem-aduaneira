import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import SettingsUsersPage from "@/app/(settings)/settings/users/page";
import { http } from "@/lib/api/config/http";

const nav = vi.hoisted(() => ({
  user: { id: "me", role: "admin" },
  replace: vi.fn(),
  search: "",
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ replace: nav.replace }),
}));
vi.mock("@/lib/auth/session-storage", () => ({ useAuthSession: () => nav }));
vi.mock("@/lib/api/config/http", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock("@/lib/api/services/public", () => ({ publicApi: {} }));

const admin = {
  name: "Admin",
  id: "admin",
  color: "rose",
  active: true,
  is_master: true,
};
const commercial = {
  id: "com",
  name: "Comercial",
  code: "comercial",
  is_system: true,
  active: true,
  color: "emerald",
};
const da = { name: "Analista DA", id: "da", color: "emerald", active: true };
const old = { name: "Antiga", id: "old", color: "slate", active: false };
const profile = {
  id: "a",
  nome: "Júlia Torres",
  email: "julia@example.com",
  ativo: true,
  setor: "Comércio",
  role: "operacao",
  tags: [da, old],
};
const me = {
  ...profile,
  id: "me",
  nome: "Admin Exemplo",
  role: "admin",
  email: "admin@example.com",
  tags: [admin],
};
const inactive = {
  ...profile,
  id: "b",
  nome: "Bruno Torres",
  ativo: false,
  email: "bruno@example.com",
  tags: [da],
};
beforeEach(() => {
  nav.user.role = "admin";
  nav.search = "";
  vi.resetAllMocks();
  vi.mocked(http.put).mockResolvedValue({ data: profile } as Awaited<
    ReturnType<typeof http.put>
  >);
  vi.mocked(http.patch).mockResolvedValue({
    data: { ...da, active: false },
  } as Awaited<ReturnType<typeof http.patch>>);
  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({
        data: url === "/users" ? [profile, me, inactive] : [admin, da, old, commercial],
      }) as Awaited<ReturnType<typeof http.get>>,
  );
});
afterEach(cleanup);

const button = (name: string | RegExp) => screen.getByRole("button", { name });
async function openTeam() {
  render(<SettingsUsersPage />);
  await screen.findByText("Júlia Torres");
}
it("cruza o texto sem acentos, tag e situação e recalcula os indicadores", async () => {
  await openTeam();
  fireEvent.change(screen.getByLabelText("Buscar na equipe"), {
    target: { value: "torres" },
  });
  fireEvent.change(screen.getByLabelText("Filtrar por tag"), {
    target: { value: "da" },
  });
  expect(button(/Total de usuários 2/)).toBeTruthy();
  fireEvent.click(button(/Usuários inativos 1/));
  expect(screen.queryByText(profile.nome)).toBeNull();
  expect(screen.getByText(inactive.nome)).toBeTruthy();
  fireEvent.click(button("Limpar filtros"));
  fireEvent.change(screen.getByLabelText("Buscar na equipe"), {
    target: { value: "julia" },
  });
  expect(button(/Total de usuários 1/)).toBeTruthy();
  expect(screen.getByText(profile.nome)).toBeTruthy();
});
it("mantém o vínculo inativo e a senha ao alterar apenas os dados pessoais", async () => {
  nav.search = "userId=a";
  await openTeam();
  expect(screen.queryByText(inactive.nome)).toBeNull();
  fireEvent.click(button("Editar Júlia Torres"));
  fireEvent.change(screen.getByLabelText("Nome"), {
    target: { value: "Júlia Silva" },
  });
  fireEvent.click(button("Salvar usuário"));
  await waitFor(() =>
    expect(http.put).toHaveBeenCalledWith("/users/user/a", {
      nome: "Júlia Silva",
      email: profile.email,
      setor: profile.setor,
      ativo: true,
    }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Ver todos os usuários" }),
  );
  expect(nav.replace).toHaveBeenCalledWith("/settings/users");
});
it("pede confirmação ao inativar e impede inativar a própria conta", async () => {
  await openTeam();
  fireEvent.click(button("Editar Admin Exemplo"));
  expect((screen.getByLabelText("Status") as HTMLSelectElement).disabled).toBe(
    true,
  );
  fireEvent.click(button("Cancelar"));
  fireEvent.click(button("Editar Júlia Torres"));
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "inactive" },
  });
  fireEvent.click(button("Salvar usuário"));
  expect(http.put).not.toHaveBeenCalled();
  const dialog = within(
    screen.getByRole("dialog", { name: "Inativar usuário?" }),
  );
  fireEvent.click(dialog.getByRole("button", { name: "Inativar usuário" }));
  await waitFor(() =>
    expect(http.put).toHaveBeenCalledWith(
      "/users/user/a",
      expect.objectContaining({ ativo: false }),
    ),
  );
});

it("informa o alcance da tag Comercial e preserva o perfil Operação", async () => {
  await openTeam();
  fireEvent.click(button("Editar Júlia Torres"));
  fireEvent.click(screen.getByLabelText("Antiga"));
  fireEvent.click(screen.getByLabelText("Comercial"));
  expect(screen.getByText(/Permite editar e publicar/)).toBeTruthy();
  fireEvent.click(button("Salvar usuário"));
  await waitFor(() =>
    expect(http.put).toHaveBeenCalledWith(
      "/users/user/a",
      expect.objectContaining({ role: "operacao", tag_ids: ["da", "com"] }),
    ),
  );
});
it("separa perfil das tags operacionais e exige exclusividade da tag Admin", async () => {
  await openTeam();
  fireEvent.click(button("Editar Júlia Torres"));
  fireEvent.click(screen.getByLabelText("Admin"));
  expect(
    (screen.getByLabelText("Analista DA") as HTMLInputElement).disabled,
  ).toBe(true);
  expect(
    (screen.getByLabelText("Perfil de acesso") as HTMLSelectElement).value,
  ).toBe("admin");
  fireEvent.click(button("Salvar usuário"));
  await waitFor(() =>
    expect(http.put).toHaveBeenCalledWith(
      "/users/user/a",
      expect.objectContaining({ tag_ids: ["admin"], role: "admin" }),
    ),
  );
});
it("só inativa uma tag após confirmar e preserva a tag mestre", async () => {
  await openTeam();
  fireEvent.click(button("Gerenciar tags"));
  expect(screen.queryByRole("button", { name: "Inativar Admin" })).toBeNull();
  fireEvent.click(button("Inativar Analista DA"));
  expect(http.patch).not.toHaveBeenCalled();
  fireEvent.click(button("Inativar tag"));
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "Inativar tag?" })).toBeNull(),
  );
  await waitFor(() =>
    expect(http.patch).toHaveBeenCalledWith("/users/tags/da", {
      active: false,
    }),
  );
});
it("permite recuperar falhas de consulta e protege o diretório de equipe", async () => {
  nav.user.role = "operacao";
  render(<SettingsUsersPage />);
  expect(screen.getByText(/Acesso restrito/)).toBeTruthy();
  expect(http.get).not.toHaveBeenCalled();
  cleanup();
  nav.user.role = "admin";
  vi.mocked(http.get).mockRejectedValueOnce(new Error("Falha"));
  render(<SettingsUsersPage />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Não foi possível carregar",
  );
  fireEvent.click(button("Tentar novamente"));
  expect(await screen.findByText(profile.nome)).toBeTruthy();
});
