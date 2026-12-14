"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { Building2, Landmark, Pencil, Banknote } from "lucide-react";
import { AdminFixedInfoSheet } from "@/components/settings/admin-fixed-info-sheet";
import { AdminSettingsPage } from "@/components/settings/settings-home";
import { PageLoading } from "@/components/scope/PageLoading";
import { cnpj } from "@/components/scope/directory/model";
import { Button } from "@/components/ui/button";
import { PageAction, PageActions } from "@/components/ui/page-actions";
import { toast } from "@/components/ui/toast";
import { organizationSettingsApi } from "@/lib/api/services/organization-settings";
import type { OrganizationMeResponse } from "@/lib/api/types/organization-api";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function OrganizationSettingsPage() {
  return (
    <AdminSettingsPage>
      <Organization />
    </AdminSettingsPage>
  );
}

function Organization() {
  const edit = useSearchParams().get("action") === "edit";
  const { data, error, mutate } = useSWR(
    "organization:me",
    organizationSettingsApi.getOrganizationMe,
  );
  if (error)
    return (
      <div role="alert" className="grid justify-items-center gap-3 p-8 text-sm">
        Não foi possível carregar os dados da organização.
        <Button variant="outline" onClick={() => void mutate()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (!data) return <PageLoading list label="Carregando organização…" />;
  return <Details key={String(edit)} data={data} edit={edit} />;
}

function Details({
  data,
  edit,
}: {
  data: OrganizationMeResponse;
  edit: boolean;
}) {
  const org = data.organization;
  const [editing, setEditing] = useState(edit);
  const [info, setInfo] = useState(data.fixedInfo);
  const bank = info.dadosBancariosCasco;
  return (
    <>
      <h1 className="font-heading text-2xl font-bold tracking-tight @lg:text-3xl">
        Minha organização
      </h1>
      <div className="grid items-start gap-4 @5xl:grid-cols-2">
        <section className="min-w-0 rounded-2xl bg-card p-4 @lg:p-5">
          <header className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <Building2 className="size-5 text-action" />
              Dados cadastrais
            </h2>
            <span
              className={
                org.ativo
                  ? "rounded-lg bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  : "rounded-lg bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
              }
            >
              {org.ativo ? "Ativa" : "Inativa"}
            </span>
          </header>
          <dl className="grid gap-3 @sm:grid-cols-2">
            <Field label="Nome da organização" value={org.nome} wide />
            <Field label="CNPJ" value={cnpj(org.cnpj)} />
            <Field label="Telefone" value={org.telefone} />
            <Field label="E-mail" value={org.email} wide />
          </dl>
        </section>
        <section className="min-w-0 rounded-2xl bg-card p-4 @lg:p-5">
          <header className="mb-4 flex min-h-10 flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <Banknote className="size-5 text-action" />
              Informações fixas
            </h2>
            <PageActions label="Ações da organização">
              <PageAction
                primary
                aria-label="Editar informações fixas"
                onClick={() => setEditing(true)}
              >
                <Pencil />
                Editar
              </PageAction>
            </PageActions>
          </header>
          <dl>
            <Field
              label="Salário mínimo vigente"
              value={
                Number(info.salarioMinimoVigente)
                  ? money.format(info.salarioMinimoVigente)
                  : null
              }
            />
          </dl>
          <h3 className="mt-5 mb-3 flex items-center gap-2 text-sm font-semibold">
            <Landmark className="size-4 text-action" />
            Dados bancários da CASCO
          </h3>
          <dl className="grid gap-3 @sm:grid-cols-2">
            <Field
              label="Banco"
              value={[bank.banco, bank.nome_banco].filter(Boolean).join(" · ")}
              wide
            />
            <Field label="Agência" value={bank.agencia} />
            <Field label="Conta" value={bank.conta} />
          </dl>
        </section>
      </div>
      {editing && (
        <AdminFixedInfoSheet
          initial={info}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setInfo(updated);
            setEditing(false);
            toast.success("Informações fixas atualizadas.");
          }}
        />
      )}
    </>
  );
}

function Field({
  label,
  value,
  wide,
}: {
  label: string;
  value: string | null;
  wide?: boolean;
}) {
  return (
    <div
      className={
        "min-w-0 rounded-xl bg-muted/60 px-4 py-3" +
        (wide ? " col-span-full" : "")
      }
    >
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium wrap-anywhere">
        {value || (
          <span className="font-normal text-muted-foreground">
            Não informado
          </span>
        )}
      </dd>
    </div>
  );
}
