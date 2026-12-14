import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  ChevronRight,
  FileText,
  Pencil,
  ShieldCheck,
  Tags,
  UserCog,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { AdminSettingsPage } from "@/components/settings/settings-home";

const sections = [
  {
    title: "Usuários e perfis",
    description: "Contas da equipe, setores e tags de identificação.",
    href: "/settings/users",
    icon: UsersRound,
    actions: [
      { title: "Novo usuário", query: "?action=new", icon: UserRoundPlus },
      { title: "Gerenciar tags", query: "?action=tags", icon: Tags },
    ],
  },
  {
    title: "Prepostos",
    description: "Contatos, localidades atendidas, tarifas e vínculos.",
    href: "/settings/prepostos",
    icon: UserCog,
    actions: [
      { title: "Novo preposto", query: "?action=new", icon: UserRoundPlus },
      {
        title: "Credenciados",
        query: "?action=credentials",
        icon: ShieldCheck,
      },
    ],
  },
  {
    title: "Minha organização",
    description: "Cadastro do Grupo Casco e informações usadas nos escopos.",
    href: "/settings/organization",
    icon: Building2,
    actions: [
      { title: "Dados cadastrais", query: "", icon: FileText },
      {
        title: "Editar informações fixas",
        query: "?action=edit",
        icon: Pencil,
      },
    ],
  },
];

export default function GeneralSettingsPage() {
  return (
    <AdminSettingsPage>
      <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
        Configurações gerais
      </h1>
      <nav aria-label="Administração" className="grid gap-4 @4xl:grid-cols-3">
        {sections.map(({ title, description, href, icon: Icon, actions }) => (
          <section
            key={href}
            className="flex min-w-0 flex-col rounded-2xl bg-card p-4 @lg:p-5"
          >
            <Link
              href={href}
              className="group flex-1 space-y-3 rounded-lg pb-5 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-action/10 p-2.5 text-action">
                  <Icon className="size-5" />
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
              </div>
              <h2 className="font-heading text-lg font-semibold group-hover:text-primary">
                {title}
              </h2>
              <p className="text-sm text-muted-foreground">{description}</p>
            </Link>
            <div className="grid gap-2">
              {actions.map(({ title, query, icon: ActionIcon }) => (
                <Link
                  key={title}
                  href={href + query}
                  className="flex items-center gap-2.5 rounded-xl bg-muted/60 p-3 text-sm font-medium hover:bg-action/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ActionIcon className="size-4 shrink-0 text-muted-foreground" />
                  {title}
                  <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </nav>
      <Link
        href="/scope/account"
        className="group flex items-center gap-3 rounded-2xl bg-card p-4 focus-visible:ring-2 focus-visible:ring-ring @lg:p-5"
      >
        <span className="rounded-xl bg-muted p-2.5">
          <UserRound className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold group-hover:text-primary">
            Minha conta
          </h2>
          <p className="text-sm text-muted-foreground">
            Página inicial e tema da sua conta.
          </p>
        </div>
        <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
      </Link>
    </AdminSettingsPage>
  );
}
