import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import Directory from "@/components/scope/directory/directory";
import BulkPage from "@/app/(scopes)/scope/bulk-edit/page";
import { applyPreview } from "@/components/scope/operations/bulk-update";
import { shortcuts } from "@/components/dashboard/search-results";
import { http } from "@/lib/api/config/http";
import { scopeApi } from "@/lib/api/services/scopes";
import type { BulkScopeUpdatePreview } from "@/lib/api/types/scope-api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user: { id: "me", role: "comercial" } }),
}));
vi.mock("@/lib/api/config/http", () => ({
  http: { get: vi.fn(), post: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

const field = "responsavel_comercial";
const targetUser = { id: "u1", name: "Júlia Lima" };
const candidate = {
  id: "s1",
  clientName: "Alfa",
  clientShortName: "Industrial",
  status: "published",
  assignments: {},
  operations: ["IMPORTACAO"],
};
function plan(ids: string[]): BulkScopeUpdatePreview {
  return {
    field,
    fieldLabel: "Responsável comercial",
    targetUser,
    requestedScopes: ids.length,
    eligibleScopes: ids.length,
    skippedScopes: 0,
    changes: ids.map((scopeId) => ({
      scopeId,
      fromUsers: [{ id: "old", name: "Anterior" }],
      toUser: targetUser,
    })),
    skipped: [],
  };
}
function routes(count = 11) {
  const items = Array.from({ length: count }, (_, i) => ({
    id: "s" + i,
    scopeId: "s" + i,
    client: "Cliente " + i,
    alias: "Industrial",
    status: i === 0 ? "draft" : "published",
    linked: true,
    date: "2026-12-10",
  }));
  const tag = { active: true, code: "comercial" };
  const user = {
    ativo: true,
    nome: targetUser.name,
    id: targetUser.id,
    tags: [tag],
    email: "julia@example.com",
  };
  const data: Record<string, unknown> = {
    "/users/responsibles": [
      user,
      { ...user, id: "u2", nome: "Outro perfil", tags: [] },
      { ...user, id: "u3", nome: "Inativo", ativo: false },
    ],
    "/scopes/bulk/options": {
      fields: [
        {
          value: field,
          label: "Responsável comercial",
          requiredTagCode: tag.code,
        },
      ],
    },
    "/scopes/bulk/candidates": { items: [candidate], total: 1 },
  };
  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({
        data: url.endsWith("/preferences") ? null : (data[url] ?? { items }),
      }) as Awaited<ReturnType<typeof http.get>>,
  );
}
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
async function choose() {
  fireEvent.change(await screen.findByLabelText("Campo a substituir"), {
    target: { value: field },
  });
  expect(screen.getAllByRole("radio")).toHaveLength(1);
  fireEvent.change(screen.getByPlaceholderText("Buscar por nome ou e-mail"), {
    target: { value: "julia" },
  });
  fireEvent.click(screen.getByRole("radio", { name: /Júlia Lima/ }));
  click("Revisar impactos");
}

it("reaproveita a seleção entre páginas e só grava publicados revisados e confirmados", async () => {
  routes();
  const preview = vi
    .spyOn(scopeApi, "previewBulkScopeUpdate")
    .mockResolvedValue({
      ...plan(["s1"]),
      requestedScopes: 2,
      skippedScopes: 1,
      skipped: [{ scopeId: "s9", reason: "already_assigned" }],
    });
  const apply = vi.spyOn(scopeApi, "applyBulkScopeUpdate").mockResolvedValue({
    ...plan(["s1"]),
    ok: true,
    operationId: "op",
    impactedScopes: 1,
    updatedScopeIds: ["s1"],
  });
  render(<Directory area="scopes" />);
  fireEvent.change(await screen.findByRole("searchbox"), {
    target: { value: "industrial" },
  });
  fireEvent.click(screen.getByLabelText("Selecionar Cliente 0"));
  expect(
    screen
      .getByRole("button", { name: "Alterar em massa" })
      .hasAttribute("disabled"),
  ).toBe(true);
  fireEvent.click(screen.getByLabelText("Selecionar Cliente 1"));
  click("Próxima");
  fireEvent.click(screen.getByLabelText("Selecionar Cliente 9"));
  click("Alterar em massa");
  click("Voltar à seleção");
  expect(screen.getByText("3 selecionados")).toBeTruthy();
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe(
    "industrial",
  );
  click("Alterar em massa");
  await choose();
  const dialog = within(screen.getByRole("dialog"));
  expect(await dialog.findByText("Ignorado · Rascunho")).toBeTruthy();
  expect(dialog.getByText(/Já possui essa atribuição/)).toBeTruthy();
  expect(preview).toHaveBeenCalledWith({
    scopeIds: ["s1", "s9"],
    field,
    targetUserId: "u1",
  });
  expect(
    vi.mocked(http.get).mock.calls.some(([key]) => key.includes("/candidates")),
  ).toBe(false);
  const input = dialog.getByRole("textbox");
  fireEvent.change(input, { target: { value: "OK" } });
  click(/Aplicar alterações/);
  expect(apply).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "ALTERAR" } });
  click(/Aplicar alterações/);
  await dialog.findByText("Alteração concluída");
  expect(apply).toHaveBeenCalledTimes(1);
  expect(apply).toHaveBeenCalledWith({
    scopeIds: ["s1"],
    field,
    targetUserId: "u1",
    operationId: expect.any(String),
  });
  click("Voltar à lista");
  await waitFor(() => expect(screen.queryByText("3 selecionados")).toBeNull());
  expect(
    vi
      .mocked(http.get)
      .mock.calls.filter(([url]) => url === "/directory/scopes"),
  ).toHaveLength(2);
}, 15000);

it("mantém a seleção avulsa, permite ajustar e bloqueia gravação sem mudanças", async () => {
  routes();
  const preview = vi
    .spyOn(scopeApi, "previewBulkScopeUpdate")
    .mockResolvedValue({
      ...plan([]),
      requestedScopes: 1,
      skippedScopes: 1,
      skipped: [{ scopeId: "s1", reason: "operation_not_enabled" }],
    });
  render(<BulkPage />);
  fireEvent.click(await screen.findByLabelText("Selecionar Alfa"));
  click("Alterar em massa (1)");
  await choose();
  expect(await screen.findByText(/Operação não habilitada/)).toBeTruthy();
  expect(
    screen.queryByRole("button", { name: /Aplicar alterações/ }),
  ).toBeNull();
  click("Ajustar alteração");
  fireEvent.change(screen.getByLabelText("Campo a substituir"), {
    target: { value: "" },
  });
  expect(
    screen
      .getByRole("button", { name: "Revisar impactos" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(preview).toHaveBeenCalledOnce();
});

it("interrompe no lote sem resposta, separa não enviados e mantém o identificador de auditoria", async () => {
  const ids = Array.from({ length: 105 }, (_, i) => "s" + i);
  const apply = vi
    .spyOn(scopeApi, "applyBulkScopeUpdate")
    .mockResolvedValueOnce({
      ...plan(ids.slice(0, 50)),
      ok: true,
      operationId: "op",
      impactedScopes: 49,
      updatedScopeIds: ids.slice(0, 49),
      skippedScopes: 1,
      skipped: [{ scopeId: "s49", reason: "already_assigned" }],
    })
    .mockRejectedValueOnce(new Error("Conexão interrompida"));
  const result = await applyPreview(plan(ids), vi.fn());
  expect(apply).toHaveBeenCalledTimes(2);
  expect(apply.mock.calls[1][0].operationId).toBe(
    apply.mock.calls[0][0].operationId,
  );
  expect(result.updated).toEqual(ids.slice(0, 49));
  expect(result.skipped[0].scopeId).toBe("s49");
  expect(result.uncertain).toEqual(ids.slice(50, 100));
  expect(result.pending).toEqual(ids.slice(100));
});

it("mantém a exportação de clientes e não oferece alterar clientes em massa", async () => {
  routes(2);
  render(<Directory area="clients" />);
  fireEvent.click(await screen.findByLabelText("Selecionar Cliente 1"));
  expect(screen.getByRole("button", { name: "Exportar" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Alterar em massa" })).toBeNull();
});

it("não trunca seleções acima de 500 em Meus escopos", async () => {
  routes(501);
  render(<Directory area="mine" />);
  fireEvent.click(await screen.findByLabelText("Selecionar Cliente 1"));
  click("Selecionar todos (501)");
  expect(screen.getByText(/Selecione até 500/)).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: "Alterar em massa" })
      .hasAttribute("disabled"),
  ).toBe(true);
});

it("retira somente os dois atalhos administrativos descontinuados", () => {
  expect(
    shortcuts("admin", "configurações")
      .map((p) => p.url)
      .filter((u) => u.startsWith("/settings/")),
  ).toEqual([
    "/settings/general",
    "/settings/users",
    "/settings/prepostos",
    "/settings/organization",
  ]);
});
