"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  CalendarPlus,
  FileText,
  LockKeyhole,
  MapPin,
  Plus,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { useClient } from "@/lib/api/hooks/use-clients-api";
import { useScope } from "@/lib/api/hooks/use-scope-api";
import type { ClientApi } from "@/lib/api/types/client-api";
import type { ScopeDetailResponse } from "@/lib/api/types/scope-api";
import { useAuthSession } from "@/lib/auth/session-storage";
import { PageLoading } from "@/components/scope/PageLoading";
import { PageAction, PageActions } from "@/components/ui/page-actions";
import { Button } from "@/components/ui/button";
import { cnpj } from "@/components/scope/directory/model";
import { CompanyHeading, StatusBadge } from "./view/CompanyHeading";
import { Detail, ContactList } from "./view/ScopeSummary";
import {
  contactsOf,
  displayLabel,
  paymentLabel,
  scopeTime,
} from "./view/scope-display";

function ClientCard({
  title,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  icon: LucideIcon;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="@container min-w-0 rounded-2xl bg-card px-5"
    >
      <div className="flex flex-wrap items-center gap-2.5 border-b py-4">
        <Icon
          aria-hidden
          className="size-[1.125rem] text-casco-red dark:text-red-300"
        />
        <h2 className="mr-auto text-sm font-semibold">{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

function Registration({ client }: { client: ClientApi }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 @5xl:gap-5">
      <ClientCard icon={Building2} title="Dados cadastrais">
        <dl className="grid gap-3 py-5 @min-[29rem]:grid-cols-3">
          <Detail
            label="Inscrição estadual"
            value={client.inscricao_estadual}
          />
          <Detail
            label="Inscrição municipal"
            value={client.inscricao_municipal}
          />
          <Detail
            label="Regime de tributação"
            value={displayLabel(client.regime_tributacao)}
          />
          <div className="col-span-full">
            <Detail label="CNAE principal" value={client.cnae_principal} />
          </div>
          <div className="col-span-full">
            <Detail label="CNAEs secundários" value={client.cnae_secundario} />
          </div>
        </dl>
      </ClientCard>
      <ClientCard icon={MapPin} title="Endereços">
        <dl className="grid gap-3 py-5 @lg:grid-cols-2">
          <Detail
            label="Escritório"
            value={client.endereco_completo_escritorio}
          />
          <Detail label="Armazém" value={client.endereco_completo_armazem} />
        </dl>
      </ClientCard>
    </div>
  );
}

function LinkedScope({ scope }: { scope: ScopeDetailResponse }) {
  return (
    <dl className="grid gap-3 py-4 @sm:grid-cols-2">
      <Detail
        label="Responsável comercial"
        value={scope.responsible_user?.nome}
      />
      <Detail
        label="Preferência de pagamento"
        value={paymentLabel(scope.draft?.financeiro?.preferencia)}
      />
      <div className="col-span-full">
        <Detail
          label="Tipos de operação"
          value={scope.draft?.operacao?.tipos?.map(displayLabel).join(" e ")}
        />
      </div>
    </dl>
  );
}

function ClientSidebar({ client }: { client: ClientApi }) {
  const { data, isLoading, error, mutate } = useScope(client.scope_id || null);
  const scope =
    client.scope_id &&
    data?.id === client.scope_id &&
    (!data.client_id || data.client_id === client.id) &&
    !error
      ? data
      : null;

  const registered = (client.contatos ?? [])
    .filter((c) => c.ativo)
    .map((c) => ({
      nome: c.nome,
      cargoDepartamento: c.cargo_departamento || "",
      telefone: c.telefone || c.whatsapp || "",
      email: c.email || "",
    }));
  const contacts =
    registered.length || !scope?.draft ? registered : contactsOf(scope.draft);
  const loadingContacts = client.scope_id && isLoading && !registered.length;
  const updated = scope?.updated_at || scope?.created_at;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 @5xl:gap-5">
      <ClientCard
        icon={FileText}
        title="Escopo"
        badge={scope && <StatusBadge status={scope.status} />}
      >
        {!client.scope_id ? (
          client.has_scope === false ? (
            <p className="py-5 text-sm text-muted-foreground">
              Cliente sem escopo vinculado.
            </p>
          ) : (
            <p className="flex items-center gap-2 py-5 text-sm text-muted-foreground">
              <LockKeyhole aria-hidden className="size-4 shrink-0" />
              Escopo com acesso restrito
            </p>
          )
        ) : isLoading ? (
          <p role="status" className="py-5 text-sm text-muted-foreground">
            Carregando escopo…
          </p>
        ) : scope ? (
          <LinkedScope scope={scope} />
        ) : (
          <div
            role="alert"
            className="grid justify-items-start gap-3 py-5 text-sm"
          >
            Não foi possível carregar o resumo do escopo.
            <Button variant="outline" size="sm" onClick={() => void mutate()}>
              Tentar novamente
            </Button>
          </div>
        )}
        {client.scope_id && (
          <div className="flex flex-wrap items-center gap-3 border-t py-3">
            <div className="flex flex-1 basis-36 flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {!!scope?.version && <span>Versão {scope.version}</span>}
              {updated && <span>Atualizado em {scopeTime(updated)}</span>}
            </div>
            <PageActions label="Ações do escopo" className="ml-auto">
              <PageAction primary asChild>
                <Link href={"/scope/view/" + client.scope_id}>
                  Ver escopo <ArrowUpRight />
                </Link>
              </PageAction>
            </PageActions>
          </div>
        )}
      </ClientCard>
      <ClientCard
        title={
          loadingContacts
            ? "Contatos"
            : !registered.length && contacts.length
              ? "Contatos do escopo"
              : "Contatos do cliente"
        }
        icon={UsersRound}
        badge={
          !loadingContacts && (
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium tabular-nums">
              {contacts.length}
            </span>
          )
        }
      >
        {loadingContacts ? (
          <p className="py-5 text-sm text-muted-foreground">
            Carregando contatos…
          </p>
        ) : (
          <ContactList contacts={contacts} preview />
        )}
      </ClientCard>
    </div>
  );
}

export default function ClientDetail({ clientId }: { clientId: string }) {
  const role = useAuthSession()?.user.role;
  const { data: client, isLoading, error, mutate } = useClient(clientId);
  if (error || (client && client.id !== clientId && !isLoading))
    return (
      <div className="grid justify-items-start gap-3 p-6" role="alert">
        Não foi possível abrir este cadastro.
        <Button variant="outline" onClick={() => void mutate()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (isLoading || !client) return <PageLoading label="Carregando cliente…" />;
  const canCreate =
    !client.scope_id &&
    client.has_scope === false &&
    (role === "admin" || role === "comercial");
  return (
    <div className="@container w-full min-w-0 bg-muted/30">
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 px-4 pt-4 pb-8 @lg:px-6 @lg:pt-6 @5xl:px-8">
        <div className="-mx-4 -mt-4 space-y-5 border-b bg-card px-4 py-5 @lg:-mx-6 @lg:-mt-6 @lg:px-6 @lg:pt-6 @5xl:-mx-8 @5xl:px-8">
          <CompanyHeading
            company={{
              name: client.razao_social?.trim() || "Cliente sem razão social",
              alias: client.nome_resumido?.trim(),
              document: cnpj(client.cnpj),
            }}
            status={client.ativo ? "active" : "inactive"}
            fallbackHref="/scope/clients"
            actionsLabel="Ações do cliente"
          >
            {canCreate ? (
              <PageAction primary asChild>
                <Link href={"/scope/new?clientId=" + client.id}>
                  <Plus /> Criar escopo
                </Link>
              </PageAction>
            ) : null}
          </CompanyHeading>
          {(client.created_at || client.updated_at) && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {client.created_at && (
                <span className="inline-flex items-center gap-2">
                  <CalendarPlus className="size-4 shrink-0" />
                  Cadastrado em {scopeTime(client.created_at)}
                </span>
              )}
              {client.updated_at && (
                <span className="inline-flex items-center gap-2">
                  <CalendarClock className="size-4 shrink-0" />
                  Atualizado em {scopeTime(client.updated_at)}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)] @5xl:gap-5">
          <Registration client={client} />
          <ClientSidebar key={client.id} client={client} />
        </div>
      </div>
    </div>
  );
}
