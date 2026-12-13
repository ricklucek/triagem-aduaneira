import type { UserRole } from "@/lib/api/types/auth-api";
import type { Area, Filters } from "./model";

export const pendingKeys = ["six", "year", "draft", "missing"] as const;
export type PendingKey = (typeof pendingKeys)[number];

export const pendingLabels = {
  six: "Publicados sem atualização há 6 meses ou mais",
  year: "Publicados sem atualização há 12 meses ou mais",
  draft: "Rascunhos",
  missing: "Clientes sem escopo",
};

export const pendingByRole: Record<UserRole, PendingKey[]> = {
  admin: [...pendingKeys],
  comercial: [...pendingKeys],
  operacao: ["six", "year"],
  credenciamento: ["missing"],
};

const paths = {
  scopes: "/scope/list",
  mine: "/scope/my-scopes",
  clients: "/scope/clients",
};

export function pendingArea(role: UserRole, key: PendingKey): Area {
  if (key === "missing") return "clients";
  return role === "operacao" ? "mine" : "scopes";
}

export function pendingHref(role: UserRole, key: PendingKey) {
  return paths[pendingArea(role, key)] + "?pendencia=" + key;
}

// O cartão e a lista precisam usar exatamente o mesmo conjunto de registros.
export const pendingFilters: Record<PendingKey, Filters> = {
  six: { status: "published", age: "6" },
  year: { status: "published", age: "12" },
  draft: { status: "draft" },
  missing: { link: "missing" },
};

export function pendingPreset(
  role: UserRole,
  area: Area,
  query: string | null,
) {
  return pendingByRole[role]?.find(
    (key) => key === query && pendingArea(role, key) === area,
  );
}
