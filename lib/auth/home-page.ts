import type { AuthUser, UserRole } from "@/lib/api/types/auth-api";

const dashboard = {
  id: "dashboard",
  label: "Visão geral",
  path: "/scope/dashboard",
};
const list = { id: "list", label: "Lista de escopos", path: "/scope/list" };
const mine = { id: "mine", label: "Meus escopos", path: "/scope/my-scopes" };
const clients = { id: "clients", label: "Clientes", path: "/scope/clients" };

// The first entry is the fallback when a preference is missing or no longer available.
const pagesByRole = {
  admin: [dashboard, list, mine, clients],
  comercial: [dashboard, list, mine, clients],
  operacao: [list, mine, dashboard],
  credenciamento: [clients, list, dashboard],
} satisfies Record<UserRole, (typeof list)[]>;

export function homePages(role: UserRole) {
  return Object.hasOwn(pagesByRole, role) ? pagesByRole[role] : [list];
}

export function resolveHome(role: UserRole, preference?: string) {
  const pages = homePages(role);
  return pages.find((page) => page.id === preference) ?? pages[0];
}

type HomeUser = Pick<AuthUser, "role" | "id">;

export function homeCookieName(user: HomeUser) {
  return "triagem.home." + encodeURIComponent(user.id);
}

export function getBrowserHome(user: HomeUser) {
  const key = homeCookieName(user) + "=";
  const preference = document.cookie
    .split("; ")
    .find((item) => item.startsWith(key));
  return resolveHome(user.role, preference?.slice(key.length));
}

export function saveBrowserHome(user: HomeUser, id: string) {
  const choice = resolveHome(user.role, id);
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${homeCookieName(user)}=${choice.id}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  return getBrowserHome(user);
}
