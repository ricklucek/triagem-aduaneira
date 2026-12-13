import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PendingOverview } from "@/components/dashboard/pending-overview";
import { pendingByRole } from "@/components/scope/directory/pending";
import Directory from "@/components/scope/directory/directory";
import {
  initialLayout,
  initialPreferences,
  type RecordRow,
} from "@/components/scope/directory/model";
import { http } from "@/lib/api/config/http";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock("@/lib/auth/session-storage", () => ({
  useAuthSession: () => ({ user: { id: "me", role: "comercial" } }),
}));
vi.mock("@/lib/api/config/http", () => ({
  http: { get: vi.fn(), put: vi.fn() },
}));

function scope(
  client: string,
  date: string,
  status: RecordRow["status"] = "published",
): RecordRow {
  return { id: client, client, scopeId: client, date, status, linked: true };
}

const scopes = [
  scope("Seis", "2026-06-14T02:59:59Z"),
  scope("Recente", "2026-06-14T03:00:00Z"),
  scope("Doze", "2025-12-14T02:59:59Z"),
  scope("Inativo", "2024-12-01T00:00:00Z", "archived"),
  scope("Rascunho", "2024-11-01T00:00:00Z", "draft"),
];
const clients = [
  { id: "c1", client: "Atlas", date: null, linked: false },
  { id: "c2", client: "Restrito", date: null, linked: true },
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T02:50:00Z"));
  const prefs = initialPreferences("scopes", false);
  prefs.defaultId = "drafts";
  prefs.views = [
    {
      ...initialLayout("scopes", prefs),
      id: "drafts",
      name: "Meus rascunhos",
      filters: { status: "draft" },
    },
  ];
  vi.mocked(http.get).mockImplementation(
    async (url: string) =>
      ({
        data: url.endsWith("/preferences")
          ? prefs
          : { items: url.endsWith("/clients") ? clients : scopes },
      }) as Awaited<ReturnType<typeof http.get>>,
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/");
});

it("conta só publicados no dia local e abre o mesmo recorte sem substituir a visão padrão", async () => {
  const panel = render(
    <PendingOverview role="comercial" chosen={pendingByRole.comercial} />,
  );
  const link = await screen.findByRole("link", {
    name: /há 6 meses ou mais 2/,
  });
  expect(
    screen.getByRole("link", { name: /há 12 meses ou mais 1/ }),
  ).toBeTruthy();
  expect(screen.getByRole("link", { name: /Rascunhos 1/ })).toBeTruthy();
  const chart = screen.getByRole("region", {
    name: "Atualização dos publicados",
  });
  expect(within(chart).getByText("3")).toBeTruthy();
  expect(within(chart).getAllByText("1")).toHaveLength(3);
  const queue = screen.getByRole("region", { name: "Pendências mais antigas" });
  expect(within(queue).getAllByRole("link")[0].getAttribute("href")).toBe(
    "/scope/view/Doze",
  );
  window.history.replaceState(null, "", link.getAttribute("href")!);
  panel.unmount();
  const list = render(<Directory area="scopes" />);
  await screen.findByText("Doze");
  expect(screen.getByText("Seis")).toBeTruthy();
  expect(screen.queryByText("Recente")).toBeNull();
  expect(screen.queryByText("Meus rascunhos")).toBeNull();
  expect(screen.queryByText("Inativo")).toBeNull();
  expect(screen.getAllByRole("row")).toHaveLength(3);
  list.unmount();
  window.history.replaceState(null, "", "/scope/list");
  render(<Directory area="scopes" />);
  await screen.findByText("Meus rascunhos");
  expect(screen.queryByText("Doze")).toBeNull();
  expect(http.put).not.toHaveBeenCalled();
});

it("não confunde vínculo restrito com cliente sem escopo ou consulta escopos no credenciamento", async () => {
  render(
    <PendingOverview
      role="credenciamento"
      chosen={pendingByRole.credenciamento}
    />,
  );
  const card = await screen.findByRole("link", {
    name: /Clientes sem escopo 1/,
  });
  expect(card.getAttribute("href")).toBe("/scope/clients?pendencia=missing");
  expect(screen.getByRole("link", { name: /Atlas/ }).getAttribute("href")).toBe(
    "/scope/clients/c1",
  );
  expect(screen.queryByText("Restrito")).toBeNull();
  expect(http.get).toHaveBeenCalledTimes(1);
  expect(http.get).toHaveBeenCalledWith("/directory/clients");
});

it("mostra falha no lugar de zero e consulta novamente só a carteira pessoal na operação", async () => {
  vi.mocked(http.get).mockRejectedValueOnce(new Error("Falha"));
  render(<PendingOverview role="operacao" chosen={pendingByRole.operacao} />);
  await screen.findByRole("alert");
  expect(screen.getAllByText("Indisponível")).toHaveLength(2);
  expect(screen.queryByText("0")).toBeNull();
  fireEvent.click(screen.getByText("Tentar novamente"));
  const link = await screen.findByRole("link", {
    name: /há 12 meses ou mais 1/,
  });
  expect(link.getAttribute("href")).toBe("/scope/my-scopes?pendencia=year");
  expect(vi.mocked(http.get).mock.calls.map(([url]) => url)).toEqual([
    "/directory/mine",
    "/directory/mine",
  ]);
});
