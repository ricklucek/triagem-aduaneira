import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Mail,
  Phone,
  Ship,
  UsersRound,
  MoveDownLeft,
  MoveUpRight,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import type { EscopoForm } from "@/domain/scope/types";
import { contactsOf, displayLabel, paymentLabel } from "./scope-display";
import { SectionLink } from "./ScopeViewTabs";

function SummaryCard({
  title,
  icon: Icon,
  to,
  children,
}: {
  title: string;
  icon: LucideIcon;
  to: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl bg-card px-5">
      <SectionLink
        id={to}
        className="group flex items-center gap-2.5 border-b py-4 text-sm font-semibold hover:text-action"
      >
        <Icon
          aria-hidden="true"
          className="size-[1.125rem] text-casco-red dark:text-red-300"
        />
        <h2>{title}</h2>
        <ArrowUpRight
          aria-hidden
          className="ml-auto size-4 text-muted-foreground group-hover:text-action"
        />
      </SectionLink>
      {children}
    </section>
  );
}

export function Detail({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1 rounded-xl bg-zinc-100 px-3.5 py-3 dark:bg-white/[0.06]">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium whitespace-pre-line wrap-anywhere">
        {value || "Não informado"}
      </dd>
    </div>
  );
}

type Contact = EscopoForm["contatos"][number];
export function ContactList({
  contacts,
  preview = false,
}: {
  contacts: Contact[];
  preview?: boolean;
}) {
  if (!contacts.length)
    return (
      <p className="py-5 text-sm text-muted-foreground">
        Nenhum contato cadastrado.
      </p>
    );
  return (
    <ul
      className={
        preview ? "grid gap-3 py-4" : "grid grid-cols-1 gap-3 @3xl:grid-cols-2"
      }
    >
      {contacts.map((c, i) => {
        const name = c.nome?.trim();
        const email = c.email?.trim();
        const phone = c.telefone?.trim();
        const position = c.cargoDepartamento?.trim();
        return (
          <li
            key={i}
            data-export-section={preview ? undefined : "Contato " + (i + 1)}
            className="flex min-w-0 items-start gap-3 rounded-xl bg-zinc-100 p-3.5 dark:bg-white/[0.06] print:bg-transparent"
          >
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold text-muted-foreground"
            >
              {name ? (
                name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()
              ) : (
                <UsersRound className="size-4" />
              )}
            </span>
            <div className="grid min-w-0 gap-1 text-sm wrap-anywhere">
              {name && (
                <span
                  data-export-field
                  data-export-label="Nome"
                  className="font-semibold"
                >
                  {name}
                </span>
              )}
              {position && (
                <span
                  data-export-field
                  data-export-label="Cargo / departamento"
                  className="text-muted-foreground"
                >
                  {position}
                </span>
              )}
              {email && (
                <a
                  href={"mailto:" + email}
                  data-export-field
                  data-export-label="E-mail"
                  className="mt-0.5 flex items-center gap-2 hover:underline"
                >
                  <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                  {email}
                </a>
              )}
              {phone && (
                <a
                  href={"tel:" + phone.replace(/[^\d+]/g, "")}
                  data-export-field
                  data-export-label="Telefone"
                  className="flex items-center gap-2 hover:underline"
                >
                  <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                  {phone}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ScopeSummary({
  scope,
  manager,
  names,
}: {
  scope: EscopoForm;
  manager: string;
  names: (ids?: string[] | null) => string | null;
}) {
  const company = scope.sobreEmpresa;
  const contacts = contactsOf(scope);
  const operations = scope.operacao.tipos;
  const incoming = scope.operacao.importacao;
  const outgoing = scope.operacao.exportacao;
  const directions = [
    {
      key: "IMPORTACAO",
      icon: MoveDownLeft,
      profile: incoming,
      products: incoming?.produtosImportados,
      modes: incoming?.modaisEntrada,
    },
    {
      key: "EXPORTACAO",
      icon: MoveUpRight,
      profile: outgoing,
      products: outgoing?.produtosExportados,
      modes: outgoing?.modaisSaida,
    },
  ] as const;
  return (
    <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)] @5xl:gap-5">
      <div className="grid min-w-0 grid-cols-1 gap-4 @5xl:gap-5">
        <SummaryCard title="Operações" to="sobre-empresa" icon={Ship}>
          {!operations.length && (
            <p className="py-5 text-sm text-muted-foreground">
              Nenhuma operação cadastrada.
            </p>
          )}
          <div className="divide-y">
            {directions.map(
              ({ key, icon: Icon, profile, modes, products }) =>
                operations.includes(key) && (
                  <div key={key} className="space-y-4 py-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          key === "IMPORTACAO"
                            ? "rounded-lg bg-primary/10 p-2 text-primary"
                            : "rounded-lg bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300"
                        }
                      >
                        <Icon className="size-4" />
                      </span>
                      <h3 className="mr-1 text-base font-semibold">
                        {displayLabel(key)}
                      </h3>
                      {modes?.map((item) => (
                        <span
                          key={item}
                          className="rounded-md bg-muted px-2 py-1 text-xs font-medium"
                        >
                          {displayLabel(item)}
                        </span>
                      ))}
                    </div>
                    <dl className="grid gap-3 @xl:grid-cols-2">
                      {products && (
                        <div className="col-span-full">
                          <Detail
                            label="Produtos"
                            value={
                              <span className="line-clamp-2" title={products}>
                                {products}
                              </span>
                            }
                          />
                        </div>
                      )}
                      <Detail
                        label="Analista DA"
                        value={names(profile?.analistaDA)}
                      />
                      <Detail
                        label="Analista AE"
                        value={names(profile?.analistaAE)}
                      />
                    </dl>
                  </div>
                ),
            )}
          </div>
        </SummaryCard>
        <SummaryCard
          title="Perfil da empresa"
          to="sobre-empresa"
          icon={Building2}
        >
          <dl className="grid gap-3 py-5 @xl:grid-cols-2">
            {scope.geral?.descricao && (
              <div className="col-span-full">
                <Detail
                  label="Atividade principal"
                  value={
                    <span className="line-clamp-3">
                      {scope.geral.descricao}
                    </span>
                  }
                />
              </div>
            )}
            <Detail
              label="Regime de tributação"
              value={displayLabel(company.regimeTributacao)}
            />
            <Detail
              label="Modalidade RADAR"
              value={displayLabel(company.modalidadeRadar)}
            />
            {company.cnaePrincipal && (
              <div className="col-span-full">
                <Detail label="CNAE principal" value={company.cnaePrincipal} />
              </div>
            )}
          </dl>
        </SummaryCard>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-4 @5xl:gap-5">
        <SummaryCard
          title="Comercial CASCO"
          to="comercial-casco"
          icon={BriefcaseBusiness}
        >
          <dl className="py-4">
            <Detail label="Responsável comercial" value={manager} />
          </dl>
        </SummaryCard>
        <SummaryCard title="Financeiro" to="financeiro" icon={WalletCards}>
          <dl className="py-4">
            <Detail
              label="Preferência de pagamento"
              value={paymentLabel(scope.financeiro.preferencia)}
            />
          </dl>
        </SummaryCard>
        <SummaryCard
          title={"Contatos (" + contacts.length + ")"}
          to="dados-cliente"
          icon={UsersRound}
        >
          <ContactList contacts={contacts.slice(0, 2)} preview />
          {contacts.length > 2 && (
            <SectionLink
              id="dados-cliente"
              className="block border-t py-3 text-sm font-medium text-action"
            >
              Ver todos os contatos
            </SectionLink>
          )}
        </SummaryCard>
      </div>
    </div>
  );
}
