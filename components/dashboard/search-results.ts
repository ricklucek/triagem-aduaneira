import {
  Building2,
  FileText,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  scopeSidebarNavigation,
  settingsSidebarNavigation,
} from "@/components/sidebar/sidebar-navigation";
import {
  cnpj,
  matchesQuery,
  normalize,
  status,
  value,
  type RecordRow,
} from "@/components/scope/directory/model";
import type { UserSummary } from "@/lib/api/types/dashboard-api";
import type { UserRole } from "@/lib/api/types/auth-api";

export type SearchItem = {
  title: string;
  detail?: string;
  document?: string;
  icon: LucideIcon;
  url: string;
};

export function shortcuts(role: UserRole, query: string) {
  const pages: (SearchItem & { keywords?: string })[] = [
    ...scopeSidebarNavigation.navMain.map((item) => ({
      ...item,
      icon: item.icon ?? FileText,
    })),
    {
      title: "Minha conta",
      detail: "Página inicial e tema",
      icon: UserRound,
      url: "/scope/account",
      keywords:
        "configurações preferências do perfil aparência modo claro escuro início suporte",
    },
  ];
  if (role === "admin" || role === "comercial") {
    pages.push({
      title: "Novo escopo",
      icon: FileText,
      url: "/scope/new",
      keywords: "criar escopo",
    });
  }
  if (role === "admin") {
    const keywords: Record<string, string> = {
      "/settings/general": "configurações gerais administração",
      "/settings/users": "perfis equipe tags contas",
      "/settings/prepostos": "contatos localidades tarifas credenciados",
      "/settings/organization":
        "dados bancários banco agência conta salário mínimo vigente informações fixas cnpj",
    };
    pages.push(
      ...settingsSidebarNavigation.navMain.map((item) => ({
        ...item,
        icon: item.icon ?? Settings,
        detail: "Configurações",
        keywords: keywords[item.url],
      })),
    );
  }
  const term = normalize(query);
  return pages.filter((item) =>
    normalize([item.title, item.detail, item.keywords].join(" ")).includes(
      term,
    ),
  );
}

export function directoryResults(
  area: "clients" | "scopes",
  rows: RecordRow[],
  query: string,
): SearchItem[] {
  const clients = area === "clients";
  return rows
    .filter((r) => matchesQuery(r, query))
    .sort((a, b) => a.client.localeCompare(b.client, "pt-BR"))
    .map((row) => ({
      title: value(row, "client"),
      document: cnpj(row.cnpj),
      detail: [row.alias, clients ? value(row, "active") : status(row)]
        .filter(Boolean)
        .join(" · "),
      url: (clients ? "/scope/clients/" : "/scope/view/") + row.id,
      icon: clients ? Building2 : FileText,
    }));
}

export function userResults(users: UserSummary[], query: string): SearchItem[] {
  const term = normalize(query);
  return users
    .filter((u) =>
      normalize([u.nome, u.email, u.setor].join(" ")).includes(term),
    )
    .map((u) => ({
      title: u.nome,
      detail: [u.email, u.setor, !u.ativo && "Inativo"]
        .filter(Boolean)
        .join(" · "),
      url: "/settings/users?userId=" + encodeURIComponent(u.id),
      icon: UserRound,
    }));
}
