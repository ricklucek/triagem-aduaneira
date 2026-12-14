import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import GeneralSettingsPage from "@/app/(settings)/settings/general/page";
import OrganizationSettingsPage from "@/app/(settings)/settings/organization/page";
import { shortcuts } from "@/components/dashboard/search-results";
import { http } from "@/lib/api/config/http";

const session = vi.hoisted(() => ({
  user: { id: "u", role: "admin" },
  search: "",
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(session.search),
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => session,
}));
vi.mock("@/lib/api/config/http", () => ({
  http: { get: vi.fn(), put: vi.fn() },
}));

const fixedInfo = {
  salarioMinimoVigente: 1234.56,
  dadosBancariosCasco: {
    banco: "001",
    nome_banco: "Banco Exemplo",
    agencia: "0123",
    conta: "00020-3",
  },
};
const organization = {
  nome: "Empresa Exemplo",
  cnpj: "12345678000190",
  telefone: null,
  email: null,
  ativo: true,
};
beforeEach(() => {
  vi.resetAllMocks();
  session.user.role = "admin";
  session.search = "";
  vi.mocked(http.get).mockResolvedValue({
    data: { organization, fixedInfo },
  } as Awaited<ReturnType<typeof http.get>>);
});
afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });

it("não solicita o cadastro nem oferece atalhos administrativos ao operador", () => {
  session.user.role = "operacao";
  render(
    <>
      <OrganizationSettingsPage />
      <GeneralSettingsPage />
    </>,
  );
  expect(screen.getAllByText(/Acesso restrito/)).toHaveLength(2);
  expect(screen.queryByRole("link")).toBeNull();
  expect(http.get).not.toHaveBeenCalled();
  expect(shortcuts("operacao", "dados bancarios")).toEqual([]);
});

it("abre a edição pelo atalho sem gravar e descarta alterações canceladas", async () => {
  render(<GeneralSettingsPage />);
  const href = screen
    .getByRole("link", { name: "Editar informações fixas" })
    .getAttribute("href")!;
  const target = new URL(href, "https://example.org");
  expect(shortcuts("admin", "salario minimo").map((s) => s.url)).toEqual([
    target.pathname,
  ]);
  cleanup();
  session.search = target.search;
  render(<OrganizationSettingsPage />);
  fireEvent.change(await screen.findByLabelText("Conta"), {
    target: { value: "alterada" },
  });
  fireEvent.click(button("Cancelar"));
  fireEvent.click(button("Editar informações fixas"));
  expect(screen.getByDisplayValue("00020-3")).toBeTruthy();
  expect(http.put).not.toHaveBeenCalled();
});

it("permite repetir a consulta e distingue cadastro da organização de informações fixas", async () => {
  vi.mocked(http.get).mockRejectedValueOnce(new Error());
  render(<OrganizationSettingsPage />);
  fireEvent.click(await screen.findByText("Tentar novamente"));
  expect(await screen.findByText(organization.nome)).toBeTruthy();
  expect(screen.getByText("12.345.678/0001-90")).toBeTruthy();
  expect(screen.getByText("001 · Banco Exemplo")).toBeTruthy();
  expect(http.get).toHaveBeenLastCalledWith("/organizations/me");
});

it("valida a moeda, mantém a edição se falhar e exibe a resposta sem perder zeros da conta", async () => {
  const update = {
    salarioMinimoVigente: 2020.09,
    dadosBancariosCasco: { ...fixedInfo.dadosBancariosCasco, conta: "00005-9" },
  };
  vi.mocked(http.put)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({ data: update } as Awaited<
      ReturnType<typeof http.put>
    >);
  render(<OrganizationSettingsPage />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Editar informações fixas" }),
  );
  const salary = screen.getByLabelText(/Salário mínimo vigente/);
  fireEvent.change(salary, { target: { value: "-2,57" } });
  fireEvent.click(button("Salvar alterações"));
  expect(screen.getByRole("alert").textContent).toMatch(/positivo/);
  expect(http.put).not.toHaveBeenCalled();
  fireEvent.change(salary, { target: { value: "2.020,09" } });
  fireEvent.change(screen.getByLabelText("Conta"), {
    target: { value: "00005-9" },
  });
  fireEvent.click(button("Salvar alterações"));
  await screen.findByText(/Não foi possível salvar/);
  expect(screen.getByDisplayValue("00005-9")).toBeTruthy();
  fireEvent.click(button("Salvar alterações"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(http.put).toHaveBeenLastCalledWith(
    "/organizations/me/settings",
    update,
  );
  expect(screen.getByText(/2\.020,09/)).toBeTruthy();
  expect(screen.getByText("00005-9")).toBeTruthy();
});
