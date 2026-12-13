import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import AuditHistoryPage from "@/app/(scopes)/scope/history/page";
import {
  groupByDay,
  queryFilters,
} from "@/app/(scopes)/scope/history/history-model";
import type { AuditEvent } from "@/lib/api/types/audit-api";

const state = vi.hoisted(() => ({
  role: "admin",
  api: {
    listEvents: vi.fn(),
    getOptions: vi.fn(),
    getEvent: vi.fn(),
    previewReversal: vi.fn(),
    reverseEvent: vi.fn(),
  },
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user: { id: "u1", role: state.role } }),
}));
vi.mock("@/lib/api/services/audit", () => ({ auditApi: state.api }));
vi.mock("@/components/ui/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const event: AuditEvent = {
  id: "e1",
  organizationId: "org",
  createdAt: "2026-12-10T02:45:00Z",
  action: "scope.updated",
  title: "Escopo atualizado — Atlas",
  targetLabel: "Atlas",
  entityType: "scope",
  entityId: "s1",
  module: "scopes",
  actor: { id: "u1", name: "Ana", email: null },
  summary: null,
  metadata: {},
  operationId: null,
  reversesEventId: null,
  affectedCount: 1,
  reversible: true,
  reversed: false,
};
const change = {
  id: "op1",
  scopeId: "s1",
  label: "Atlas",
  changedFields: ["draft.financeiro.preferencia"],
  before: { draft: { financeiro: { preferencia: "PIX" } } },
  after: { draft: { financeiro: { preferencia: "BOLETO" } } },
};
beforeEach(() => {
  vi.clearAllMocks();
  state.role = "admin";
  state.api.listEvents.mockResolvedValue({ items: [event], total: 1 });
  state.api.getEvent.mockResolvedValue({ ...event, changes: [change] });
  state.api.getOptions.mockResolvedValue({
    modules: ["scopes"],
    actions: ["scope.updated"],
    actors: [event.actor],
  });
  state.api.previewReversal.mockResolvedValue({
    eventId: "e1",
    reversible: true,
    eligible: 1,
    conflicts: 0,
    skipped: 0,
    items: [],
  });
});
afterEach(cleanup);

it("usa o mesmo dia de Brasília no agrupamento e nos dois extremos do filtro", () => {
  const events = [{ ...event, createdAt: "2026-12-10T03:00:00Z" }, event];
  expect(groupByDay(events).map(([day]) => day)).toEqual([
    "2026-12-10",
    "2026-12-09",
  ]);
  expect(
    queryFilters({ dateFrom: "2026-12-09", dateTo: "2026-12-09" }),
  ).toEqual({
    dateFrom: "2026-12-09T03:00:00.000Z",
    dateTo: "2026-12-10T02:59:59.999999Z",
  });
});

it("mantém a busca ao aplicar filtros, rejeita período invertido e remove apenas a ação", async () => {
  render(<AuditHistoryPage />);
  await screen.findByText("Atlas");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "  Atlas " },
  });
  fireEvent.click(screen.getByText("Filtros"));
  const apply = screen.getByText("Aplicar filtros") as HTMLButtonElement;
  fireEvent.change(screen.getByLabelText("De"), {
    target: { value: "2026-12-10" },
  });
  fireEvent.change(screen.getByLabelText("Até"), {
    target: { value: "2026-12-09" },
  });
  expect(apply.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Até"), {
    target: { value: "2026-12-11" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Ação" }), {
    target: { value: "scope.updated" },
  });
  fireEvent.click(apply);
  expect(state.api.listEvents).toHaveBeenLastCalledWith(
    expect.objectContaining({ q: "Atlas", action: "scope.updated", offset: 0 }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Remover Escopo atualizado" }),
  );
  expect(state.api.listEvents).toHaveBeenLastCalledWith(
    expect.objectContaining({
      q: "Atlas",
      action: undefined,
      dateFrom: "2026-12-10T03:00:00.000Z",
    }),
  );
});

it("compara o campo correto sem oferecer reversão ao usuário comum", async () => {
  state.role = "operacao";
  render(<AuditHistoryPage />);
  fireEvent.click(await screen.findByText("Atlas"));
  expect(await screen.findByText("PIX")).toBeTruthy();
  expect(screen.getByText("BOLETO")).toBeTruthy();
  expect(screen.getByText("Ver escopo").getAttribute("href")).toBe(
    "/scope/view/s1",
  );
  expect(screen.queryByText("Analisar reversão")).toBeNull();
  expect(state.api.previewReversal).not.toHaveBeenCalled();
});

it("mostra os dados das exclusões e permite ler valores completos sem link para o escopo excluído", async () => {
  const long = "x".repeat(650);
  state.api.getEvent.mockResolvedValue({
    ...event,
    action: "scope.deleted",
    reversible: false,
    changes: [
      {
        ...change,
        changedFields: ["value"],
        before: { clientName: long },
        after: null,
      },
    ],
  });
  render(<AuditHistoryPage />);
  fireEvent.click(await screen.findByText("Atlas"));
  fireEvent.click(await screen.findByText("Ver valor completo"));
  expect(screen.getByText(long)).toBeTruthy();
  expect(screen.queryByText("Ver escopo")).toBeNull();
});

it("só permite ao administrador reverter o evento analisado após confirmação literal", async () => {
  state.api.reverseEvent.mockResolvedValue({
    event: { ...event, id: "e2", reversible: false },
    result: { reverted: 1 },
  });
  render(<AuditHistoryPage />);
  fireEvent.click(await screen.findByText("Atlas"));
  fireEvent.click(await screen.findByText("Analisar reversão"));
  const field = await screen.findByRole("textbox");
  const confirm = screen.getByText("Reverter elegíveis");
  fireEvent.change(field, { target: { value: "reverter" } });
  fireEvent.click(confirm);
  expect(state.api.reverseEvent).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: "REVERTER" } });
  fireEvent.click(confirm);
  await waitFor(() =>
    expect(state.api.reverseEvent).toHaveBeenCalledWith("e1"),
  );
  await waitFor(() => expect(state.api.listEvents).toHaveBeenCalledTimes(2));
});
