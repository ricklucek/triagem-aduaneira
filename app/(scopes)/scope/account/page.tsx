"use client";

import { Headset, House, Palette, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { useAuthSession } from "@/lib/auth/session-storage";
import { useCurrentUser } from "@/lib/api/hooks/use-auth";
import type { AuthUser } from "@/lib/api/types/auth-api";
import { useHomePreference } from "@/components/user/home-preference";
import { PageLoading } from "@/components/scope/PageLoading";

export default function AccountPage() {
  const session = useAuthSession();
  const { data } = useCurrentUser();
  if (!session) return <PageLoading label="Carregando perfil…" />;
  const user = data?.id === session.user.id ? data : session.user;
  return <Profile key={user.id} user={user} />;
}

function Profile({ user }: { user: AuthUser }) {
  const { selected, changeHome, pages } = useHomePreference(user);
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5 px-4 py-6 sm:p-8">
      <h1 className="font-heading text-2xl font-bold">Minha conta</h1>
      <section className="flex items-center gap-4 rounded-2xl border bg-card p-5">
        <UserRound className="size-11 shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary" />
        <div className="min-w-0 wrap-anywhere">
          <h2 className="font-semibold">{user.nome}</h2>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-sm capitalize">{user.setor || user.role}</p>
        </div>
      </section>
      <section className="divide-y rounded-2xl border bg-card px-5">
        <h2 className="py-4 font-semibold">Preferências neste navegador</h2>
        <label className="flex flex-wrap items-center gap-3 py-4 text-sm">
          <House className="size-4 text-muted-foreground" /> Página inicial
          <select
            className="ml-auto rounded-lg border bg-card px-3 py-2"
            value={selected}
            onChange={(e) => changeHome(e.target.value)}
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3 py-4 text-sm">
          <Palette className="size-4 text-muted-foreground" /> Tema
          <select
            className="ml-auto rounded-lg border bg-card px-3 py-2"
            value={resolvedTheme ?? "light"}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </select>
        </label>
      </section>
      <section
        id="suporte"
        className="scroll-mt-20 rounded-2xl border bg-card p-5"
      >
        <h2 className="flex items-center gap-2 font-semibold">
          <Headset className="size-4" /> Suporte
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Para corrigir os dados da conta ou solicitar acesso, entre em contato
          com o administrador da sua organização e informe o e-mail do perfil
          acima.
        </p>
      </section>
    </div>
  );
}
