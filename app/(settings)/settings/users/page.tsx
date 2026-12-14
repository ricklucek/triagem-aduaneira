"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Ellipsis,
  Pencil,
  Search,
  ShieldCheck,
  Tags,
  UserCheck,
  UserRoundPlus,
  UsersRound,
  UserX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  PageAction,
  PageActions,
  ActionDivider,
} from "@/components/ui/page-actions";
import { toast } from "@/components/ui/toast";
import { PageLoading } from "@/components/scope/PageLoading";
import { normalize } from "@/components/scope/directory/model";
import {
  UserFormSheet,
  roleLabels,
} from "@/components/settings/user-form-sheet";
import { UserTagBadge } from "@/components/settings/user-tag-badge";
import { UserTagManagerSheet } from "@/components/settings/user-tag-manager-sheet";
import { StatusConfirmation } from "@/components/settings/status-confirmation";
import { useUsers, useUserTags } from "@/lib/api/hooks/use-dashboards";
import { usersApi } from "@/lib/api/services/users";
import type { UserSummary } from "@/lib/api/types/dashboard-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { cn } from "@/lib/utils";

const metrics = {
  all: {
    label: "Total de usuários",
    icon: UsersRound,
    color: "bg-action/10 text-action",
    matches: () => true,
  },
  active: {
    label: "Usuários ativos",
    icon: UserCheck,
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    matches: (u: UserSummary) => u.ativo,
  },
  inactive: {
    label: "Usuários inativos",
    icon: UserX,
    color: "bg-muted text-muted-foreground",
    matches: (u: UserSummary) => !u.ativo,
  },
  admins: {
    label: "Administradores ativos",
    icon: ShieldCheck,
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    matches: (u: UserSummary) => u.ativo && u.role === "admin",
  },
};
type Status = keyof typeof metrics;
const dateTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});
type Panel =
  | { type: "user"; user?: UserSummary }
  | { type: "status"; user: UserSummary }
  | { type: "tags" };

export default function SettingsUsersPage() {
  const session = useAuthSession();
  const params = useSearchParams();
  const userId = params.get("userId");
  const action = userId ? null : params.get("action");
  if (!session) return <PageLoading list label="Validando acesso…" />;
  if (session.user.role !== "admin")
    return <p className="p-6 text-sm">Acesso restrito ao administrador.</p>;
  return (
    <UserDirectory
      key={session.user.id + ":" + userId + ":" + action}
      action={action}
      current={session.user.id}
      userId={userId}
    />
  );
}

function UserDirectory({
  action,
  current,
  userId,
}: {
  action: string | null;
  current: string;
  userId: string | null;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [tagId, setTag] = useState("");
  const [panel, setPanel] = useState<Panel | null>(
    action === "new"
      ? { type: "user" }
      : action === "tags"
        ? { type: "tags" }
        : null,
  );
  const accounts = useUsers({ include_inactive: true });
  const catalog = useUserTags(true);
  const refresh = async () => {
    await Promise.all([accounts.mutate(), catalog.mutate()]);
  };
  const close = () => setPanel(null);
  if (accounts.error || catalog.error)
    return (
      <div
        className="grid w-full self-start justify-items-center gap-3 p-8 text-sm"
        role="alert"
      >
        Não foi possível carregar{" "}
        {accounts.error ? "os usuários" : "as tags da equipe"}.
        <Button variant="outline" onClick={refresh}>
          Tentar novamente
        </Button>
      </div>
    );
  if (!accounts.data || !catalog.data)
    return <PageLoading list label="Carregando usuários…" />;
  const tags = catalog.data;
  const query = normalize(search.trim());
  const subset = accounts.data.filter((u) => {
    if (userId && u.id !== userId) return false;
    if (
      tagId === "none"
        ? u.tags.length > 0
        : tagId && !u.tags.some((t) => t.id === tagId)
    )
      return false;
    return (
      !query ||
      [
        u.nome,
        u.email,
        u.setor || "",
        roleLabels[u.role],
        ...u.tags.map((t) => t.name),
      ].some((value) => normalize(value).includes(query))
    );
  });
  const users = subset.filter(metrics[status].matches);
  const refreshing = accounts.isLoading || catalog.isLoading;
  function clear() {
    setStatus("all");
    setTag("");
    setSearch("");
    if (userId) router.replace("/settings/users");
  }
  async function toggle(user: UserSummary) {
    if (user.ativo) await usersApi.deleteUser(user.id);
    else await usersApi.updateUser(user.id, { ativo: true });
    toast.success(user.ativo ? "Usuário inativado." : "Usuário reativado.");
    close();
    await refresh();
  }
  return (
    <main className="@container min-h-full w-full min-w-0 bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
            Usuários e perfis
          </h1>
          <PageActions label="Ações da equipe" className="flex-wrap">
            <PageAction
              disabled={refreshing}
              onClick={() => setPanel({ type: "tags" })}
            >
              <Tags />
              Gerenciar tags
            </PageAction>
            <ActionDivider />
            <PageAction
              primary
              disabled={refreshing}
              onClick={() => setPanel({ type: "user" })}
            >
              <UserRoundPlus />
              Novo usuário
            </PageAction>
          </PageActions>
        </header>
        {!userId && (
          <section
            aria-label="Filtrar usuários por situação"
            className="grid grid-cols-2 gap-3 @4xl:grid-cols-4"
          >
            {(Object.keys(metrics) as Status[]).map((key) => {
              const { icon: Icon, color, label, matches } = metrics[key];
              return (
                <button
                  key={key}
                  aria-pressed={key === status}
                  onClick={() => setStatus(status === key ? "all" : key)}
                  className="flex min-h-28 flex-col justify-between gap-3 rounded-2xl border bg-card p-3 text-left shadow-xs transition-colors hover:border-action/70 aria-pressed:border-action aria-pressed:ring-1 aria-pressed:ring-action/10 @lg:p-4"
                >
                  <span className="flex items-center gap-2 text-sm font-medium wrap-anywhere text-muted-foreground">
                    <span className={cn("rounded-lg p-1.5", color)}>
                      <Icon size={18} />
                    </span>
                    {label}
                  </span>
                  <strong className="font-heading text-3xl leading-none font-semibold tabular-nums">
                    {subset.filter(matches).length}
                  </strong>
                </button>
              );
            })}
          </section>
        )}
        <section
          className="min-w-0 rounded-2xl border bg-card shadow-xs"
          aria-label="Equipe"
        >
          <div className="flex flex-wrap items-center gap-3 p-4 @lg:px-5">
            {userId ? (
              <Button variant="outline" onClick={clear}>
                Ver todos os usuários
              </Button>
            ) : (
              <>
                <div className="relative min-w-0 basis-full @xl:max-w-md @xl:flex-1">
                  <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
                  <Input
                    type="search"
                    aria-label="Buscar na equipe"
                    placeholder="Buscar por nome, e-mail, setor ou tag"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="h-10 bg-background pl-9"
                  />
                </div>
                <select
                  className="h-10 min-w-0 max-w-full truncate rounded-lg border bg-background px-3 text-sm @xl:max-w-56"
                  aria-label="Filtrar por tag"
                  value={tagId}
                  onChange={(event) => setTag(event.target.value)}
                >
                  <option value="">Todas as tags</option>
                  <option value="none">Sem tags</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.active ? "" : " (inativa)"}
                    </option>
                  ))}
                </select>
                {(status !== "all" || search || tagId) && (
                  <Button variant="ghost" size="sm" onClick={clear}>
                    <X />
                    Limpar filtros
                  </Button>
                )}
              </>
            )}
            <span
              className="ml-auto text-sm text-muted-foreground"
              role="status"
            >
              {refreshing
                ? "Atualizando…"
                : users.length +
                  (users.length === 1 ? " usuário" : " usuários")}
            </span>
          </div>
          {users.length === 0 ? (
            <p className="border-t px-4 py-10 text-center text-sm text-muted-foreground">
              {userId
                ? "Usuário não encontrado."
                : "Nenhum usuário encontrado com estes filtros."}
            </p>
          ) : (
            <table className="block w-full text-left text-sm @4xl:table @4xl:table-fixed">
              <thead className="hidden border-y bg-muted/40 text-xs text-muted-foreground @4xl:table-header-group">
                <tr className="[&>th]:py-3 [&>th]:pr-3">
                  <th className="w-[29%] pl-5">Usuário</th>
                  <th className="w-[24%]">Tags do perfil</th>
                  <th className="w-[19%]">Acesso e setor</th>
                  <th className="w-24">Status</th>
                  <th>Atualizado em</th>
                  <th className="w-14" aria-label="Ações" />
                </tr>
              </thead>
              <tbody className="block divide-y @4xl:table-row-group">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="relative grid grid-cols-2 items-center gap-3 p-4 wrap-anywhere hover:bg-muted/25 max-@4xl:first:border-t @4xl:table-row @4xl:[&>td]:py-4 @4xl:[&>td]:pr-3"
                  >
                    <td className="col-span-2 pr-9 @4xl:pl-5">
                      <button
                        aria-label={"Editar " + user.nome}
                        disabled={refreshing}
                        className="flex w-full items-center gap-3 text-left hover:text-action"
                        onClick={() => setPanel({ type: "user", user })}
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-action/10 text-xs font-semibold text-action">
                          {user.nome
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <strong className="font-semibold">{user.nome}</strong>
                          {user.id === current && (
                            <span className="ml-1 text-xs text-muted-foreground">
                              (você)
                            </span>
                          )}
                          <span className="block text-xs text-muted-foreground">
                            {user.email}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="col-span-2">
                      <div className="flex flex-wrap gap-1.5">
                        {user.tags.length ? (
                          user.tags.map((t) => (
                            <UserTagBadge
                              key={t.id}
                              tag={t}
                              className="max-w-full whitespace-normal wrap-anywhere"
                            />
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Sem tags
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {roleLabels[user.role]}
                      <span className="block text-xs text-muted-foreground">
                        {user.setor || "—"}
                      </span>
                    </td>
                    <td className="text-right @4xl:text-left">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium",
                          user.ativo
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <span className="size-1.5 rounded-full bg-current" />
                        {user.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="col-span-2 text-xs text-muted-foreground">
                      <span className="@4xl:hidden">Atualizado em: </span>
                      {user.updated_at
                        ? dateTime.format(new Date(user.updated_at))
                        : "—"}
                    </td>
                    <td className="absolute top-4 right-3 @4xl:static">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={refreshing}
                            aria-label={"Ações de " + user.nome}
                          >
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-xl p-1.5"
                        >
                          <DropdownMenuItem
                            onSelect={() => setPanel({ type: "user", user })}
                          >
                            <Pencil />
                            Editar usuário
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={user.id === current}
                            variant={user.ativo ? "destructive" : "default"}
                            onSelect={() => setPanel({ type: "status", user })}
                          >
                            {user.ativo ? (
                              <>
                                <UserX />
                                Inativar usuário
                              </>
                            ) : (
                              <>
                                <UserCheck />
                                Reativar usuário
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        {panel?.type === "user" && (
          <UserFormSheet
            user={panel.user}
            current={current}
            tags={tags}
            onClose={close}
            onSaved={refresh}
          />
        )}
        {panel?.type === "tags" && (
          <UserTagManagerSheet tags={tags} onClose={close} onSaved={refresh} />
        )}
        {panel?.type === "status" && (
          <StatusConfirmation
            active={panel.user.ativo}
            name={panel.user.nome}
            kind="usuário"
            onClose={close}
            onConfirm={() => toggle(panel.user)}
          />
        )}
      </div>
    </main>
  );
}
