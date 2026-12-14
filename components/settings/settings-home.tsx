"use client";

import type { ReactNode } from "react";
import { PageLoading } from "@/components/scope/PageLoading";
import { useAuthSession } from "@/lib/auth/session-storage";

export function AdminSettingsPage({ children }: { children: ReactNode }) {
  const session = useAuthSession();
  if (!session) return <PageLoading list label="Validando acesso…" />;
  if (session.user.role !== "admin")
    return <p className="p-6 text-sm">Acesso restrito ao administrador.</p>;
  return (
    <main
      key={session.user.id}
      className="@container min-h-full w-full min-w-0 bg-muted/30"
    >
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 p-3 @lg:p-6 @5xl:p-8">
        {children}
      </div>
    </main>
  );
}
