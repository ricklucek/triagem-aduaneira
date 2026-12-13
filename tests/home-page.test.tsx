import { afterEach, describe, expect, it } from "vitest";
import {
  getBrowserHome,
  homeCookieName,
  homePages,
  resolveHome,
  saveBrowserHome,
} from "@/lib/auth/home-page";

const admin = { id: "first", role: "admin" } as const;
const operator = { id: "second", role: "operacao" } as const;

afterEach(() => {
  for (const user of [admin, operator]) {
    document.cookie = `${homeCookieName(user)}=; Max-Age=0; Path=/`;
  }
});

describe("Página inicial da Casco", () => {
  it("mantém um padrão por nível e permite escolher o painel em todos eles", () => {
    for (const role of [
      "admin",
      "comercial",
      "operacao",
      "credenciamento",
    ] as const) {
      expect(homePages(role).map((p) => p.path)).toContain("/scope/dashboard");
    }
    expect(resolveHome("admin").path).toBe("/scope/dashboard");
    expect(resolveHome("comercial").path).toBe("/scope/dashboard");
    expect(resolveHome("operacao").path).toBe("/scope/list");
    expect(resolveHome("credenciamento").path).toBe("/scope/clients");
  });

  it("mantém escolhas separadas em um computador compartilhado", () => {
    saveBrowserHome(admin, "clients");
    saveBrowserHome(operator, "mine");
    expect(getBrowserHome(admin).path).toBe("/scope/clients");
    expect(getBrowserHome(operator).path).toBe("/scope/my-scopes");
  });

  it("descarta uma tela indisponível depois de uma mudança de perfil", () => {
    saveBrowserHome(admin, "clients");
    expect(getBrowserHome({ ...admin, role: "operacao" }).path).toBe(
      "/scope/list",
    );
  });

  it("não usa valores desconhecidos da preferência como destinos de navegação", () => {
    expect(resolveHome("operacao", "/settings/users").path).toBe("/scope/list");
    expect(resolveHome("admin", "https://example.org").path).toBe(
      "/scope/dashboard",
    );
  });
});
