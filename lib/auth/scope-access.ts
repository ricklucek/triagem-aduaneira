import type { UserRole } from "@/lib/api/types/auth-api";
import type { ScopeStatus } from "@/lib/api/types/scope-api";

export function canManageScopes(role?: UserRole) {
  return role === "admin" || role === "comercial";
}

// A API verifica a tag e a visibilidade do registro. O perfil da sessão
// só serve de alternativa durante a implantação com uma API anterior.
export function canEditScope(
  status: ScopeStatus | undefined,
  allowed: boolean | undefined,
  roleAllowsEdit: boolean,
) {
  return (
    (status === "draft" || status === "published") &&
    (allowed ?? roleAllowsEdit)
  );
}
