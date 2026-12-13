"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { useClient } from "@/lib/api/hooks/use-clients-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { PageLoading } from "@/components/scope/PageLoading";
import { PageActions, PageAction } from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import { cnpj, formatDay, localDay } from "@/components/scope/directory/model";

export default function ClientDetail({ clientId }: { clientId: string }) {
  const router = useRouter();
  const user = useAuthSession()?.user;
  const { data: client, isLoading, error, mutate } = useClient(clientId);
  if (error)
    return (
      <div className="grid gap-3 p-6" role="alert">
        Não foi possível abrir este cadastro.
        <Button variant="outline" onClick={() => void mutate()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (isLoading || !client) return <PageLoading label="Carregando cliente…" />;
  const edit = user?.role === "admin" || user?.role === "comercial";
  const fields = [
    ["CNPJ", cnpj(client.cnpj)],
    ["Situação", client.ativo ? "Ativo" : "Inativo"],
    ["Inscrição estadual", client.inscricao_estadual],
    ["Inscrição municipal", client.inscricao_municipal],
    ["Regime tributário", client.regime_tributacao],
    ["CNAE principal", client.cnae_principal],
    ["Endereço do escritório", client.endereco_completo_escritorio],
    ["Atualizado em", formatDay(localDay(client.updated_at))],
  ];
  return (
    <div className="grid min-w-0 gap-5 bg-muted/30 p-4 md:p-8">
      <div>
        <Button
          variant="ghost"
          onClick={() =>
            window.history.length > 1
              ? router.back()
              : router.push("/scope/clients")
          }
        >
          <ArrowLeft />
          Voltar
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6">
        <div className="min-w-0 flex-1 basis-72 wrap-anywhere">
          <h1 className="font-heading text-2xl font-bold">
            {client.razao_social}
          </h1>
          {client.nome_resumido?.trim() && (
            <p className="mt-1 text-muted-foreground">{client.nome_resumido}</p>
          )}
        </div>
        {client.scope_id ? (
          <PageActions label="Ações do cliente">
            <PageAction primary asChild>
              <Link href={"/scope/view/" + client.scope_id}>
                <FileText />
                Ver escopo
              </Link>
            </PageAction>
          </PageActions>
        ) : client.has_scope === false ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Sem escopo</span>
            {edit && (
              <PageActions label="Ações do cliente">
                <PageAction primary asChild>
                  <Link href={"/scope/new?clientId=" + client.id}>
                    <Plus />
                    Criar escopo
                  </Link>
                </PageAction>
              </PageActions>
            )}
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">
            Escopo com acesso restrito
          </span>
        )}
      </div>
      <section className="rounded-2xl border bg-card p-6">
        <h2 className="font-heading text-lg font-semibold">Dados do cliente</h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-2">
          {fields.map(([label, text]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-medium wrap-anywhere">{text || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
