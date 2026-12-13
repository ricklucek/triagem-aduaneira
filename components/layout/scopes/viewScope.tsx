"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Barcode,
  BookUser,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileBadge,
  Globe2,
  Handshake,
  Landmark,
  Paperclip,
  ReceiptText,
  Truck,
  UsersRound,
  WalletCards,
  Warehouse,
  type LucideIcon,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  RotateCw,
  X,
} from "lucide-react";
import { ScopeAttachments } from "@/components/scope/ScopeAttachments";
import { useScopeAttachments } from "@/lib/api/hooks/use-scope-attachments";

import type { EscopoForm } from "@/domain/scope/types";
import { LOCAIS } from "@/domain/scope/locations";
import { useScope, useScopeMetadata } from "@/lib/api/hooks/use-scope-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { ScopeDetailResponse } from "@/lib/api/types/scope-api";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";
import { ScopeHeading } from "./view/ScopeHeading";
import { ContactList, ScopeSummary } from "./view/ScopeSummary";
import {
  companyOf,
  contactsOf,
  displayLabel,
  paymentLabel,
} from "./view/scope-display";
import { useOrganizationSettingsByKey } from "@/lib/api/hooks/use-dashboards";
import { ScopeViewTabs } from "./view/ScopeViewTabs";
import { HighlightField } from "./view/HighlightField";
import { TaxRegimeStatus } from "./view/TaxRegimeStatus";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  collectScopeExportDocument,
  downloadScopeExcel,
  downloadScopePdf,
} from "@/lib/scope/export-scope";
import {
  consumptionSubtypeLabels,
  destinationLabels,
  icmsDestinationLabel,
  includesIcmsDestination,
} from "@/domain/scope/destination";

const text = (v: unknown) =>
  v == null || v === "" || (Array.isArray(v) && v.length === 0)
    ? null
    : String(v);

const currency = (v?: number | null, currencyCode = "BRL") =>
  v == null || Number.isNaN(v)
    ? null
    : new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: currencyCode,
      }).format(v);

const servicePricingTypeLabel = (value?: string | null) => {
  if (value === "SALARIO_MINIMO") return "Um salário mínimo vigente";
  if (value === "MEIO_SALARIO_MINIMO") return "Meio salário mínimo vigente";
  if (value === "OUTRO") return "Outro";
  return text(value);
};

const advisoryPricingTypeLabel = (value?: string | null) => {
  if (value === "OUTRO") return "Outro";
  if (value === "SALARIO_MINIMO" || value === "MEIO_SALARIO_MINIMO") {
    return "Meio salário mínimo vigente";
  }
  return text(value);
};

const manualServiceValue = (type?: string | null, value?: number | null) =>
  type === "OUTRO" ? currency(value) : null;

const date = (v?: string | null) => {
  if (!v) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!match) return v;

  const [, year, month, day] = match;

  return `${day}/${month}/${year}`;
};

const list = (v?: Array<string | number | null> | null) =>
  !v?.length ? null : v.filter(Boolean).join(", ");

const queryList = (v?: Array<string | number | null> | null) =>
  !v?.length ? "" : v.filter(Boolean).map(String).join(",");

function citiesFromSelectedImportLocais(selected?: string[] | null) {
  if (!selected?.length) return [];

  const selectedValues = new Set(selected);

  return Array.from(
    new Set(
      LOCAIS.filter((local) => selectedValues.has(local.value)).flatMap(
        (local) => local.cities,
      ),
    ),
  );
}

function importPrepostoCities(
  importacao?: EscopoForm["operacao"]["importacao"],
) {
  const cidadesDesembaraco = importacao?.cidadesLocaisDesembaraco ?? [];
  if (cidadesDesembaraco.length > 0) return cidadesDesembaraco;

  const cidadesEntrada = importacao?.cidadesLocaisEntrada ?? [];
  if (cidadesEntrada.length > 0) return cidadesEntrada;

  const cidadesDerivadasDesembaraco = citiesFromSelectedImportLocais(
    importacao?.locaisDesembaraco,
  );
  if (cidadesDerivadasDesembaraco.length > 0)
    return cidadesDerivadasDesembaraco;

  return citiesFromSelectedImportLocais(importacao?.locaisEntrada);
}

const account = (
  v?: {
    banco?: string | null;
    agencia?: string | null;
    conta?: string | null;
  } | null,
) =>
  !v || (!v.banco && !v.agencia && !v.conta)
    ? null
    : `Banco: ${text(v.banco)} • Agência: ${text(v.agencia)} • Conta: ${text(
        v.conta,
      )}`;

const contaPagamentoLabel = (v?: string | null) => {
  if (v === "CASCO") return "CASCO";
  if (v === "CLIENTE") return "Cliente";
  return text(v);
};

const shouldShowClientAccount = (contaPagamento?: string | null) =>
  contaPagamento === "CLIENTE";

const freightResponsibleLabel = (value?: string | null) => {
  if (!value || value === "CASCO") return "CASCO";
  if (value === "TERCEIRO") return "Empresa terceira";
  if (value === "CASO_A_CASO") return "Caso a caso";
  return value;
};

const modalLocalList = (v?: Array<string | null> | null) =>
  !v?.length
    ? null
    : v
        .filter((modal): modal is string => Boolean(modal))
        .map(displayLabel)
        .join(", ");

const urfLocationList = (v?: Array<string | null> | null) =>
  !v?.length
    ? null
    : v
        .filter((location): location is string => Boolean(location))
        .map(
          (location) =>
            LOCAIS.find((option) => option.value === location)?.label ??
            location,
        )
        .join(", ");

const answers = {
  SIM: {
    label: "Sim",
    dot: "bg-emerald-600 dark:bg-emerald-400",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100",
    icon: CheckCircle2,
    service: "Contrata",
    exportLabel: "Contratado",
  },
  NAO: {
    label: "Não",
    dot: "bg-red-600 dark:bg-red-400",
    badge: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100",
    icon: X,
    service: "Não contrata",
    exportLabel: "Não contratado",
  },
  CASO_A_CASO: {
    label: "Caso a caso",
    dot: "bg-yellow-500 dark:bg-yellow-400",
    badge:
      "bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100",
    icon: Info,
    service: "Caso a caso",
    exportLabel: "Caso a caso",
  },
};

function answerOf(value?: string | null) {
  switch (value?.trim().toUpperCase()) {
    case "SIM":
      return answers.SIM;
    case "NÃO":
    case "NAO":
      return answers.NAO;
    case "CASO A CASO":
    case "CASO_A_CASO":
      return answers.CASO_A_CASO;
  }
}

function Field({
  choice = false,
  label,
  value,
  previewChars = 180,
  exportValue,
}: {
  label: string;
  value: React.ReactNode | null;
  choice?: boolean;
  previewChars?: number;
  exportValue?: string | null;
}) {
  const [expanded, setExpanded] = useState(false);

  if (value == null || value === false || value === "") return null;

  const isPlainText = typeof value === "string" || typeof value === "number";
  const rawText = isPlainText ? String(value) : null;
  const answer = choice ? answerOf(rawText) : undefined;
  const shouldCollapse = Boolean(rawText && rawText.length > previewChars);
  const visibleText =
    shouldCollapse && !expanded
      ? `${rawText?.slice(0, previewChars).trimEnd()}...`
      : rawText;

  return (
    <div
      data-export-field
      data-export-label={label}
      data-export-value={exportValue ?? rawText ?? undefined}
      className="min-w-0 break-inside-avoid rounded-xl bg-zinc-100 px-3.5 py-3 dark:bg-white/[0.06] print:bg-transparent print:p-1"
    >
      {label ? (
        <p className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          {answer && (
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full [print-color-adjust:exact] ${answer.dot}`}
            />
          )}
          {label}
        </p>
      ) : null}

      <div className="text-sm font-medium whitespace-pre-line wrap-anywhere">
        {shouldCollapse ? (
          <>
            <span className="print:hidden">{visibleText}</span>
            <span className="hidden print:inline">{rawText}</span>
          </>
        ) : (
          (answer?.label ?? value)
        )}
      </div>

      {shouldCollapse ? (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="mt-2 h-auto p-0 text-xs font-semibold print:hidden"
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? "Ver menos" : "Ver mais"}
        </Button>
      ) : null}
    </div>
  );
}

function PasswordField({ password }: { password?: string | null }) {
  const [visible, setVisible] = useState(false);

  if (!password) return null;

  return (
    <Field
      label="Senha"
      exportValue="Não incluída na exportação por segurança"
      value={
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 break-all font-mono print:hidden">
            {visible ? password : "••••••••"}
          </span>
          <span className="hidden print:inline">••••••••</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 print:hidden"
            aria-label={visible ? "Ocultar senha" : "Revelar senha"}
            title={visible ? "Ocultar senha" : "Revelar senha"}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </Button>
        </div>
      }
    />
  );
}

type ThirdPartyFreightProvider = {
  empresa?: string | null;
  nomeSistema?: string | null;
  url?: string | null;
  login?: string | null;
  senha?: string | null;
  contato?: string | null;
  observacoes?: string | null;
};

function ThirdPartyFreightProvidersView({
  providers,
}: {
  providers?: ThirdPartyFreightProvider[] | null;
}) {
  if (!providers?.length) {
    return (
      <div className="col-span-full">
        <Field
          label="Prestadores terceiros"
          value="Nenhum prestador cadastrado"
        />
      </div>
    );
  }

  return (
    <div className="grid gap-3 col-span-full">
      {providers.map((provider, index) => (
        <Card key={index} className="gap-3 border-0 p-0 shadow-none">
          <div>
            <p className="text-sm font-semibold">
              Prestador {index + 1}
              {provider.empresa ? ` · ${provider.empresa}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              Credenciais do sistema de frete internacional
            </p>
          </div>

          <Grid>
            <Field label="Empresa" value={text(provider.empresa)} />
            <Field label="Sistema" value={text(provider.nomeSistema)} />
            <Field
              label="URL"
              value={
                provider.url ? (
                  <a
                    href={provider.url}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all underline underline-offset-2"
                  >
                    {provider.url}
                  </a>
                ) : null
              }
            />
            <Field label="Contato" value={text(provider.contato)} />
            <Field label="Login" value={text(provider.login)} />
            <PasswordField password={provider.senha} />
            <div className="col-span-full">
              <HighlightField
                label="Observações"
                value={text(provider.observacoes)}
              />
            </div>
          </Grid>
        </Card>
      ))}
    </div>
  );
}

function TitleField({
  label,
  value,
  exportValue,
}: {
  label: string;
  value: React.ReactNode | null;
  exportValue?: string;
}) {
  if (!value) return null;

  return (
    <div
      data-export-field
      data-export-label={label}
      data-export-value={
        exportValue ?? (typeof value === "string" ? value : undefined)
      }
      className="col-span-full min-w-0 not-first:pt-2"
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <p className="text-sm font-semibold">{label}</p>
        <div className="text-sm font-medium wrap-break-word whitespace-pre-line text-wrap">
          {value}
        </div>
      </div>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 @md/section:grid-cols-2">
      {children}
    </div>
  );
}

function ViewCard({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      data-export-section={title}
      className="@container/section min-w-0 gap-0 rounded-2xl border-0 px-4 py-0 shadow-none @lg:px-5"
    >
      <h2 className="flex items-center gap-2.5 pt-5 text-base font-semibold">
        <Icon
          aria-hidden="true"
          className="size-5 shrink-0 text-casco-red dark:text-red-300"
        />
        {title}
      </h2>
      <div className="grid min-w-0 grid-cols-1 gap-4 py-4">{children}</div>
    </Card>
  );
}

type ScopeNcm = {
  codigo?: string | null;
  possuiBeneficio?: "SIM" | "NAO" | null;
  descricaoBeneficio?: string | null;
};

function NcmView({
  title,
  ncms,
  observation,
}: {
  title: string;
  ncms?: ScopeNcm[] | null;
  observation?: string | null;
}) {
  const registeredNcms = (ncms ?? []).filter((ncm) => ncm.codigo);

  return (
    <ViewCard icon={Barcode} title={title}>
      {registeredNcms.length ? (
        <div className="grid gap-3">
          {registeredNcms.map((ncm, index) => (
            <Card key={index} className="gap-3 border-0 p-0 shadow-none">
              <Grid>
                <Field
                  label={index === 0 ? "NCM principal" : `NCM ${index + 1}`}
                  value={text(ncm.codigo)}
                />
                <Field
                  choice
                  label="Possui benefício"
                  value={text(ncm.possuiBeneficio)}
                />
                <HighlightField
                  label="Descrição do benefício"
                  value={text(ncm.descricaoBeneficio)}
                />
              </Grid>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState>Nenhum NCM cadastrado.</EmptyState>
      )}

      <HighlightField label="Observação sobre NCM" value={text(observation)} />
    </ViewCard>
  );
}

function PaymentAccountFields({
  contaPagamento,
  dadosContaCliente,
  subject,
}: {
  contaPagamento?: string | null;
  dadosContaCliente?: {
    banco?: string | null;
    agencia?: string | null;
    conta?: string | null;
  } | null;
  subject: string;
}) {
  return (
    <>
      <Field
        label={`Conta para pagamento ${subject}`}
        value={contaPagamentoLabel(contaPagamento)}
      />

      {shouldShowClientAccount(contaPagamento) ? (
        <Field
          label={`Dados bancários do cliente ${subject}`}
          value={account(dadosContaCliente)}
        />
      ) : null}

      {contaPagamento === "CASCO" ? (
        <Field label={`Responsável pelo pagamento ${subject}`} value="CASCO" />
      ) : null}
    </>
  );
}

function FederalTaxItem({
  title,
  tax,
}: {
  title: string;
  tax?: {
    regime?: string | null;
    detalheBeneficio?: string | null;
  } | null;
}) {
  if (!tax) return null;

  return (
    <Card className="gap-2 border-0 p-0 shadow-none">
      <h6 className="text-sm font-semibold">{title}</h6>
      <TaxRegimeStatus
        regime={tax.regime}
        description={text(tax.detalheBeneficio)}
      />
    </Card>
  );
}

function FederalTaxesView({
  impostosFederais,
}: {
  impostosFederais?: {
    contaPagamento?: string | null;
    dadosContaCliente?: {
      banco?: string | null;
      agencia?: string | null;
      conta?: string | null;
    } | null;
    ii?: {
      regime?: string | null;
      detalheBeneficio?: string | null;
    } | null;
    ipi?: {
      regime?: string | null;
      detalheBeneficio?: string | null;
    } | null;
    pis?: {
      regime?: string | null;
      detalheBeneficio?: string | null;
    } | null;
    cofins?: {
      regime?: string | null;
      detalheBeneficio?: string | null;
    } | null;
    observacao?: string | null;
  } | null;
}) {
  if (!impostosFederais) return null;

  return (
    <>
      <Separator className="my-2" />
      <h5 className="text-sm font-semibold">Impostos federais</h5>

      <Grid>
        <PaymentAccountFields
          subject="dos impostos federais"
          contaPagamento={impostosFederais.contaPagamento}
          dadosContaCliente={impostosFederais.dadosContaCliente}
        />

        <HighlightField
          label="Observações dos impostos federais"
          value={text(impostosFederais.observacao)}
        />
      </Grid>

      <div className="grid grid-cols-1 gap-3 @md/section:grid-cols-2">
        <FederalTaxItem title="II" tax={impostosFederais.ii} />
        <FederalTaxItem title="IPI" tax={impostosFederais.ipi} />
        <FederalTaxItem title="PIS" tax={impostosFederais.pis} />
        <FederalTaxItem title="COFINS" tax={impostosFederais.cofins} />
      </div>
    </>
  );
}

function AfrmmView({
  afrmm,
}: {
  afrmm?: {
    contaPagamento?: string | null;
    dadosContaCliente?: {
      banco?: string | null;
      agencia?: string | null;
      conta?: string | null;
    } | null;
    regime?: string | null;
    detalheBeneficio?: string | null;
    observacao?: string | null;
  } | null;
}) {
  if (!afrmm) return null;

  return (
    <>
      <Separator className="my-2" />
      <h5 className="text-sm font-semibold">AFRMM</h5>

      <Grid>
        <PaymentAccountFields
          subject="do AFRMM"
          contaPagamento={afrmm.contaPagamento}
          dadosContaCliente={afrmm.dadosContaCliente}
        />

        <TaxRegimeStatus
          regime={afrmm.regime}
          description={text(afrmm.detalheBeneficio)}
        />

        <HighlightField
          label="Observações AFRMM"
          value={text(afrmm.observacao)}
        />
      </Grid>
    </>
  );
}

function ServiceBlock({
  title,
  enabled,
  mode,
  children,
}: {
  title: string;
  enabled?: boolean | null;
  mode?: keyof typeof answers;
  children: React.ReactNode;
}) {
  if (!enabled) return null;
  const answer = answerOf(mode);
  const Icon = answer?.icon;

  return (
    <>
      <TitleField
        label={title}
        value={
          answer && Icon ? (
            <Badge className={answer.badge}>
              <Icon aria-hidden="true" />
              {answer.service}
            </Badge>
          ) : (
            <Badge variant="secondary">Habilitado</Badge>
          )
        }
        exportValue={answer?.exportLabel ?? "Habilitado"}
      />
      {children}
    </>
  );
}

type ImportServices = NonNullable<EscopoForm["servicos"]["importacao"]>;
type ExportServices = NonNullable<EscopoForm["servicos"]["exportacao"]>;
type PrepostoService = ImportServices["preposto"];

function PrepostoCatalogDetails({ service }: { service: PrepostoService }) {
  const selected = service.prepostoSelecionado;
  const tariff = selected?.tarifaSelecionada;
  const credentials = selected?.credenciados ?? [];

  return (
    <>
      <Field
        label="Valor acordado"
        value={currency(
          service.valor ?? selected?.valor,
          selected?.moeda ?? "BRL",
        )}
      />
      <Field label="Localidade" value={text(selected?.descricaoLocal)} />
      <Field label="Preposto selecionado" value={text(selected?.nome)} />
      <Field label="Contato" value={text(selected?.contatoNome)} />
      <Field label="Telefone" value={text(selected?.telefone)} />
      <Field label="E-mail" value={text(selected?.email)} />
      <Field label="Tarifa aplicada" value={text(tariff?.condicao)} />
      <Field
        label="Classificação da tarifa"
        value={tariff ? (tariff.principal ? "Principal" : "Condicional") : null}
      />
      <Field
        label="Valor cadastrado da tarifa"
        value={
          tariff?.valor != null
            ? currency(tariff.valor, tariff.moeda || "BRL")
            : text(tariff?.valorDescricao ?? selected?.valorDescricao)
        }
      />
      <HighlightField
        label="Observações da tarifa"
        value={text(tariff?.observacoes)}
      />

      {credentials.length > 0 ? (
        <div className="grid gap-3 col-span-full">
          <TitleField
            label="Despachantes credenciados"
            value={`${credentials.length} cadastrado${credentials.length === 1 ? "" : "s"}`}
          />
          <div className="grid grid-cols-1 gap-3 @md/section:grid-cols-2">
            {credentials.map((credential) => (
              <Card
                key={credential.id}
                data-export-field
                data-export-label={`Despachante credenciado - ${credential.nome}`}
                data-export-value={[
                  credential.categoria,
                  credential.registroRfb
                    ? `Registro RFB: ${credential.registroRfb}`
                    : null,
                  credential.cpfMascarado
                    ? `CPF: ${credential.cpfMascarado}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" - ")}
                className="gap-2 border-0 bg-zinc-100 p-3 shadow-none dark:bg-white/[0.06]"
              >
                <p className="text-sm font-semibold">{credential.nome}</p>
                <p className="text-xs text-muted-foreground">
                  {[
                    credential.categoria,
                    credential.registroRfb
                      ? `Registro RFB: ${credential.registroRfb}`
                      : null,
                    credential.cpfMascarado
                      ? `CPF: ${credential.cpfMascarado}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "Sem dados complementares"}
                </p>
              </Card>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function AdvisoryServiceView({
  title,
  service,
}: {
  title: string;
  service?: ImportServices["assessoria"] | ExportServices["assessoria"];
}) {
  if (!service?.habilitado) {
    return <EmptyState>Serviço de assessoria não contratado.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock title={title} enabled={service.habilitado} mode="SIM">
        <Field
          label="Tipo de valor"
          value={advisoryPricingTypeLabel(service.tipoValor)}
        />
        <Field
          label="Valor"
          value={manualServiceValue(service.tipoValor, service.valor)}
        />
        <Field
          label="Última atualização"
          value={date(service.ultimaAtualizacao)}
        />
        <HighlightField
          label="Observação da assessoria"
          value={text(service.observacao)}
        />
      </ServiceBlock>
    </Grid>
  );
}

function InsuranceServiceView({
  title,
  service,
}: {
  title: string;
  service?:
    | ImportServices["seguroInternacional"]
    | ExportServices["seguroInternacional"];
}) {
  if (!service?.habilitado) {
    return <EmptyState>Seguro internacional não contratado.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock
        title={title}
        enabled={service.habilitado}
        mode={service.modalidade ?? undefined}
      >
        <Field choice label="Modalidade" value={text(service.modalidade)} />
        <Field label="Valor mínimo" value={currency(service.valorMinimo)} />
        <Field
          label="% sobre frete + mercadoria (CFR/CPT)"
          value={text(service.percentualSobreCfr)}
        />
        <Field
          label="Data de inclusão da apólice"
          value={date(service.dataInclusaoApolice)}
        />
        <HighlightField
          label="Descrição complementar"
          value={text(service.descricaoComplementar)}
        />
      </ServiceBlock>
    </Grid>
  );
}

function InternationalFreightServiceView({
  title,
  service,
}: {
  title: string;
  service?:
    ImportServices["freteInternacional"] | ExportServices["freteInternacional"];
}) {
  if (!service?.habilitado) {
    return <EmptyState>Frete internacional não contratado.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock
        title={title}
        enabled={service.habilitado}
        mode={service.modalidade ?? undefined}
      >
        <Field choice label="Modalidade" value={text(service.modalidade)} />
        <Field
          choice
          label="Responsável pela contratação"
          value={freightResponsibleLabel(service.responsavelFrete)}
        />
        <Field label="% PTAX negociada" value={text(service.ptaxNegociado)} />
        <HighlightField
          label="Observação do frete internacional"
          value={text(service.observacao)}
        />
        {service.responsavelFrete === "TERCEIRO" ? (
          <ThirdPartyFreightProvidersView
            providers={service.prestadoresTerceiros}
          />
        ) : null}
      </ServiceBlock>
    </Grid>
  );
}

function RoadFreightServiceView({
  title,
  service,
}: {
  title: string;
  service?:
    ImportServices["freteRodoviario"] | ExportServices["freteRodoviario"];
}) {
  if (!service?.habilitado) {
    return <EmptyState>Frete rodoviário não contratado.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock
        title={title}
        enabled={service.habilitado}
        mode={service.modalidade ?? undefined}
      >
        <Field choice label="Modalidade" value={text(service.modalidade)} />
        <HighlightField
          label="Observação geral"
          value={text(service.observacaoGeral)}
        />
      </ServiceBlock>
    </Grid>
  );
}

function ImportCustomsServicesView({
  services,
  scope,
}: {
  services?: ImportServices;
  scope: EscopoForm;
}) {
  if (!services) {
    return <EmptyState>Sem configuração de serviços de importação.</EmptyState>;
  }

  const hasCustomsService =
    services.despachoAduaneiroImportacao?.habilitado ||
    services.preposto?.habilitado ||
    services.emissaoLiLpco?.habilitado ||
    services.cadastroCatalogoProdutos?.habilitado ||
    services.emissaoNfe?.habilitado ||
    Boolean(services.regimeEspecial?.length);

  if (!hasCustomsService) {
    return <EmptyState>Sem serviços aduaneiros contratados.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock
        title="Despacho aduaneiro de importação"
        enabled={services.despachoAduaneiroImportacao?.habilitado}
        mode="SIM"
      >
        <Field
          label="Tipo de valor"
          value={servicePricingTypeLabel(
            services.despachoAduaneiroImportacao?.tipoValor,
          )}
        />
        <Field
          label="Valor"
          value={manualServiceValue(
            services.despachoAduaneiroImportacao?.tipoValor,
            services.despachoAduaneiroImportacao?.valor,
          )}
        />
        <Field
          label="Última atualização"
          value={date(services.despachoAduaneiroImportacao?.ultimaAtualizacao)}
        />
        <HighlightField
          label="Observação do despacho"
          value={text(services.despachoAduaneiroImportacao?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Preposto"
        enabled={services.preposto?.habilitado}
        mode={services.preposto?.modalidade ?? undefined}
      >
        <PrepostoCatalogDetails service={services.preposto} />
        <Field
          choice
          label="Incluso no desembaraço CASCO"
          value={text(services.preposto?.inclusoNoDesembaracoCasco)}
        />
        <Field
          label="Consultar prepostos"
          value={
            <Link
              href={
                "/scope/prepostos?cidade=" +
                queryList(importPrepostoCities(scope.operacao.importacao)) +
                "&operacao=IMPORTACAO"
              }
            >
              <span className="underline">Abrir relação de prepostos</span>
            </Link>
          }
        />
        <HighlightField
          label="Observação do preposto"
          value={text(services.preposto?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Emissão LI/LPCO"
        enabled={services.emissaoLiLpco?.habilitado}
        mode={services.emissaoLiLpco?.modalidade ?? undefined}
      >
        <Field
          choice
          label="Modalidade"
          value={text(services.emissaoLiLpco?.modalidade)}
        />
        <Field label="Valor" value={currency(services.emissaoLiLpco?.valor)} />
        <HighlightField
          label="Observação"
          value={text(services.emissaoLiLpco?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Cadastro de catálogo de produtos"
        enabled={services.cadastroCatalogoProdutos?.habilitado}
        mode={services.cadastroCatalogoProdutos?.modalidade ?? undefined}
      >
        <Field
          choice
          label="Modalidade"
          value={text(services.cadastroCatalogoProdutos?.modalidade)}
        />
        <Field
          label="Valor"
          value={currency(services.cadastroCatalogoProdutos?.valor)}
        />
        <HighlightField
          label="Observação"
          value={text(services.cadastroCatalogoProdutos?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Emissão de NF-e"
        enabled={services.emissaoNfe?.habilitado}
        mode={services.emissaoNfe?.modalidade ?? undefined}
      >
        <Field
          choice
          label="Modalidade"
          value={text(services.emissaoNfe?.modalidade)}
        />
        <Field label="Valor" value={currency(services.emissaoNfe?.valor)} />
        <HighlightField
          label="Observação"
          value={text(services.emissaoNfe?.observacao)}
        />
      </ServiceBlock>

      {services.regimeEspecial?.length ? (
        <div className="grid gap-3 col-span-full">
          <TitleField label="Regimes especiais" value="Cadastrados" />
          {services.regimeEspecial.map((regime, index) => (
            <Field
              key={index}
              label={regime.nomeRegime}
              value={currency(regime.valor)}
            />
          ))}
        </div>
      ) : null}
    </Grid>
  );
}

function ExportCustomsServicesView({
  services,
}: {
  services?: ExportServices;
}) {
  if (!services) {
    return <EmptyState>Sem configuração de serviços de exportação.</EmptyState>;
  }

  const hasCustomsService =
    services.despachoAduaneiroExportacao?.habilitado ||
    services.preposto?.habilitado ||
    services.certificadoOrigem?.habilitado ||
    services.certificadoFitossanitario?.habilitado ||
    services.outrosCertificados?.habilitado ||
    Boolean(services.regimeEspecial?.length);

  if (!hasCustomsService) {
    return <EmptyState>Sem serviços aduaneiros contratados.</EmptyState>;
  }

  return (
    <Grid>
      <ServiceBlock
        title="Despacho aduaneiro de exportação"
        enabled={services.despachoAduaneiroExportacao?.habilitado}
        mode="SIM"
      >
        <Field
          label="Tipo de valor"
          value={servicePricingTypeLabel(
            services.despachoAduaneiroExportacao?.tipoValor,
          )}
        />
        <Field
          label="Valor"
          value={manualServiceValue(
            services.despachoAduaneiroExportacao?.tipoValor,
            services.despachoAduaneiroExportacao?.valor,
          )}
        />
        <Field
          label="Última atualização"
          value={date(services.despachoAduaneiroExportacao?.ultimaAtualizacao)}
        />
        <HighlightField
          label="Observação do despacho"
          value={text(services.despachoAduaneiroExportacao?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Preposto"
        enabled={services.preposto?.habilitado}
        mode={services.preposto?.modalidade ?? undefined}
      >
        <PrepostoCatalogDetails service={services.preposto} />
        <Field
          choice
          label="Incluso no desembaraço CASCO"
          value={text(services.preposto?.inclusoNoDesembaracoCasco)}
        />
        <Field
          label="Cidades, portos e fronteiras"
          value={list(services.preposto?.cidadesLiberacao)}
        />
        <Field
          label="Outro porto"
          value={text(services.preposto?.outroPorto)}
        />
        <Field
          label="Outra fronteira"
          value={text(services.preposto?.outraFronteira)}
        />
        <HighlightField
          label="Observação do preposto"
          value={text(services.preposto?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Certificado de origem"
        enabled={services.certificadoOrigem?.habilitado}
        mode={services.certificadoOrigem?.modalidade ?? undefined}
      >
        <Field
          choice
          label="Modalidade"
          value={text(services.certificadoOrigem?.modalidade)}
        />
        <Field
          label="Valor"
          value={currency(services.certificadoOrigem?.valor)}
        />
        <HighlightField
          label="Observação"
          value={text(services.certificadoOrigem?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Certificado fitossanitário"
        enabled={services.certificadoFitossanitario?.habilitado}
        mode={services.certificadoFitossanitario?.modalidade ?? undefined}
      >
        <Field
          choice
          label="Modalidade"
          value={text(services.certificadoFitossanitario?.modalidade)}
        />
        <Field
          label="Valor"
          value={currency(services.certificadoFitossanitario?.valor)}
        />
        <HighlightField
          label="Observação"
          value={text(services.certificadoFitossanitario?.observacao)}
        />
      </ServiceBlock>

      <ServiceBlock
        title="Outros certificados"
        enabled={services.outrosCertificados?.habilitado}
        mode="SIM"
      >
        {(services.outrosCertificados?.itens ?? []).map((item, index) => (
          <Field key={index} label={item.chave} value={currency(item.valor)} />
        ))}
      </ServiceBlock>

      {services.regimeEspecial?.length ? (
        <div className="grid gap-3 col-span-full">
          <TitleField label="Regimes especiais" value="Cadastrados" />
          {services.regimeEspecial.map((regime, index) => (
            <Field
              key={index}
              label={regime.nomeRegime}
              value={currency(regime.valor)}
            />
          ))}
        </div>
      ) : null}
    </Grid>
  );
}

function ScopeDetails({
  record,
  responsaveis,
  attachments,
  attachmentCount,
}: {
  record: ScopeDetailResponse;
  responsaveis: ScopeResponsible[];
  attachments: React.ReactNode;
  attachmentCount?: number;
}) {
  const { draft } = record;
  const scope = {
    ...draft,
    sobreEmpresa: draft.sobreEmpresa ?? {},
    operacao: { ...draft.operacao, tipos: draft.operacao?.tipos ?? [] },
    servicos: draft.servicos ?? {},
    financeiro: draft.financeiro ?? {},
  };
  const company = companyOf(record);
  const contacts = contactsOf(scope);
  const importacao = scope.operacao.importacao;
  const exportacao = scope.operacao.exportacao;
  const importServices = scope.servicos.importacao;
  const exportServices = scope.servicos.exportacao;
  const showImport = scope.operacao.tipos.includes("IMPORTACAO");
  const showExport = scope.operacao.tipos.includes("EXPORTACAO");

  const { data: salarioMinimoData } = useOrganizationSettingsByKey(
    "salario_minimo_vigente",
  );
  const { data: ctaBancariaData } = useOrganizationSettingsByKey(
    "dados_bancarios_casco",
  );

  const salarioMinimo = salarioMinimoData?.valor;
  const ctaBancariaCasco = ctaBancariaData ?? {};
  const payment = paymentLabel(scope.financeiro.preferencia);
  const people = new Map(
    responsaveis.map((person) => [person.id, person.nome]),
  );
  const responsibleNames = (ids?: string[] | null) =>
    list(
      [...new Set(ids ?? [])].map(
        (id) => people.get(id) ?? "Usuário indisponível",
      ),
    );
  const manager =
    record.responsible_user?.nome ||
    people.get(scope.sobreEmpresa.responsavelComercial) ||
    "Não informado";

  const operationCards = (
    importContent: React.ReactNode,
    exportContent: React.ReactNode,
  ) => (
    <div
      className={
        showImport && showExport
          ? "grid grid-cols-1 items-start gap-4 @5xl:grid-cols-2"
          : "grid grid-cols-1 gap-4"
      }
    >
      {showImport ? (
        <ViewCard icon={ArrowDownLeft} title="Importação">
          {importContent}
        </ViewCard>
      ) : null}
      {showExport ? (
        <ViewCard icon={ArrowUpRight} title="Exportação">
          {exportContent}
        </ViewCard>
      ) : null}
      {!showImport && !showExport ? (
        <EmptyState>Nenhuma operação cadastrada.</EmptyState>
      ) : null}
    </div>
  );

  const tabs = [
    {
      id: "dados-cliente",
      icon: BookUser,
      label: "Dados do cliente",
      content: (
        <ViewCard icon={BookUser} title="Contatos">
          <ContactList contacts={contacts} />
        </ViewCard>
      ),
    },
    {
      id: "sobre-empresa",
      icon: Building2,
      label: "Sobre a empresa",
      content: (
        <div className="grid gap-4">
          <ViewCard icon={Warehouse} title="Atividade principal">
            <HighlightField
              label="Descrição da atividade"
              value={text(scope.geral?.descricao)}
            />
            {!scope.geral?.descricao ? (
              <EmptyState>Atividade principal não informada.</EmptyState>
            ) : null}
          </ViewCard>

          <ViewCard icon={Building2} title="Dados cadastrais">
            <Grid>
              <Field label="Razão social" value={company.name} />
              <Field label="Nome resumido" value={company.alias} />
              <Field label="CNPJ" value={company.document} />
              <Field
                label="Inscrição estadual"
                value={text(scope.sobreEmpresa.inscricaoEstadual)}
              />
              <Field
                label="Inscrição municipal"
                value={text(scope.sobreEmpresa.inscricaoMunicipal)}
              />
              <Field
                label="Endereço do escritório"
                value={text(scope.sobreEmpresa.enderecoCompletoEscritorio)}
              />
              <Field
                label="Endereço do armazém"
                value={text(scope.sobreEmpresa.enderecoCompletoArmazem)}
              />
              <Field
                label="CNAE principal"
                value={text(scope.sobreEmpresa.cnaePrincipal)}
              />
              <Field
                label="CNAEs secundários"
                value={text(scope.sobreEmpresa.cnaeSecundario)}
              />
              <Field
                label="Regime de tributação"
                value={displayLabel(scope.sobreEmpresa.regimeTributacao)}
              />
              <Field
                label="Modalidade RADAR"
                value={displayLabel(scope.sobreEmpresa.modalidadeRadar)}
              />
              <Field
                label="Tipos de operação"
                value={list(scope.operacao.tipos.map(displayLabel))}
              />
            </Grid>
          </ViewCard>

          {showImport && importacao ? (
            <ViewCard icon={ArrowDownLeft} title="Perfil da importação">
              <Grid>
                <Field
                  label="Produtos importados"
                  value={text(importacao.produtosImportados)}
                />
                <Field
                  choice
                  label="Vínculo com exportador"
                  value={text(importacao.vinculoComExportador)}
                />
                <Field
                  label="Modais de entrada"
                  value={modalLocalList(importacao.modaisEntrada)}
                />
                <Field
                  label="Locais de entrada"
                  value={list(importacao.locaisEntrada)}
                />
                <Field
                  label="Outro local de entrada"
                  value={text(importacao.outroLocalEntrada)}
                />
                <Field
                  label="Locais de desembaraço"
                  value={list(importacao.locaisDesembaraco)}
                />
                <Field
                  label="Outro local de desembaraço"
                  value={text(importacao.outroLocalDesembaraco)}
                />
                <Field
                  label="Destinação"
                  value={list(
                    destinationLabels(
                      importacao.destinacao,
                      importacao.subtipoConsumo,
                    ),
                  )}
                />
                <Field
                  label="Subtipo de consumo"
                  value={list(
                    consumptionSubtypeLabels(
                      importacao.destinacao,
                      importacao.subtipoConsumo,
                    ),
                  )}
                />
              </Grid>
            </ViewCard>
          ) : null}

          {showExport && exportacao ? (
            <ViewCard icon={ArrowUpRight} title="Perfil da exportação">
              <Grid>
                <Field
                  label="Produtos exportados"
                  value={text(exportacao.produtosExportados)}
                />
                <Field
                  label="Modal de saída"
                  value={modalLocalList(exportacao.modaisSaida)}
                />
                <Field
                  label="URF de despacho"
                  value={urfLocationList(exportacao.urfsDespacho)}
                />
                <Field
                  label="Outra URF de despacho"
                  value={text(exportacao.outraUrfDespacho)}
                />
                <Field
                  label="URF de embarque/saída"
                  value={urfLocationList(exportacao.urfsEmbarque)}
                />
                <Field
                  label="Outra URF de embarque/saída"
                  value={text(exportacao.outraUrfEmbarque)}
                />
                <Field
                  label="Destinação"
                  value={list(
                    destinationLabels(
                      exportacao.destinacao,
                      exportacao.subtipoConsumo,
                    ),
                  )}
                />
                <Field
                  label="Subtipo de consumo"
                  value={list(
                    consumptionSubtypeLabels(
                      exportacao.destinacao,
                      exportacao.subtipoConsumo,
                    ),
                  )}
                />
              </Grid>
            </ViewCard>
          ) : null}
        </div>
      ),
    },
    {
      id: "tributos",
      icon: ReceiptText,
      label: "Tributos",
      content: (
        <div className="grid gap-4">
          {!(showImport && importacao) && !(showExport && exportacao) && (
            <ViewCard icon={ReceiptText} title="Tributos">
              <EmptyState>Nenhuma operação cadastrada.</EmptyState>
            </ViewCard>
          )}
          {showImport && importacao ? (
            <NcmView
              title="NCMs da importação"
              ncms={importacao.ncms}
              observation={importacao.observacaoNcms}
            />
          ) : null}

          {showExport && exportacao ? (
            <NcmView
              title="NCMs da exportação"
              ncms={exportacao.ncms}
              observation={exportacao.observacaoNcms}
            />
          ) : null}

          {showImport && importacao ? (
            <ViewCard icon={ReceiptText} title="Tributos da importação">
              <FederalTaxesView
                impostosFederais={importacao.impostosFederais}
              />
              <AfrmmView afrmm={importacao.afrmm} />

              <Separator className="my-2" />
              <h5 className="text-sm font-semibold">ICMS</h5>
              <Grid>
                <PaymentAccountFields
                  subject="do ICMS"
                  contaPagamento={importacao.icms?.contaPagamento}
                  dadosContaCliente={importacao.icms?.dadosContaCliente}
                />
                <TaxRegimeStatus
                  label="Regime geral"
                  regime={importacao.icms?.regime}
                  description={text(importacao.icms?.observacao)}
                />
                {importacao.icms?.regime !== "BENEFICIO" ? (
                  <HighlightField
                    label="Observações ICMS"
                    value={text(importacao.icms?.observacao)}
                  />
                ) : null}
              </Grid>

              <div className="grid grid-cols-1 gap-3 @md/section:grid-cols-2">
                {Object.entries(importacao.icms?.porDestinacao ?? {})
                  .filter(
                    ([destinacao, detalhe]) =>
                      detalhe &&
                      includesIcmsDestination(
                        importacao.destinacao,
                        importacao.subtipoConsumo,
                        destinacao,
                      ),
                  )
                  .map(([destinacao, detalhe]) => (
                    <Card
                      key={destinacao}
                      className="gap-2 border-0 p-0 shadow-none"
                    >
                      <h6 className="text-sm font-semibold">
                        {icmsDestinationLabel(destinacao)}
                      </h6>
                      <div className="grid gap-3">
                        <TaxRegimeStatus
                          regime={detalhe?.regime}
                          showDescription={false}
                        />
                        <Grid>
                          <Field
                            label="Alíquota base"
                            value={text(detalhe?.recolhida)}
                          />
                          <Field
                            label="Alíquota efetiva"
                            value={text(detalhe?.efetiva)}
                          />
                        </Grid>
                      </div>
                    </Card>
                  ))}
              </div>
            </ViewCard>
          ) : null}
        </div>
      ),
    },
    {
      id: "comercial-casco",
      icon: BriefcaseBusiness,
      label: "Comercial CASCO",
      content: (
        <ViewCard icon={UsersRound} title="Equipe responsável">
          <Grid>
            <Field label="Responsável comercial" value={manager} />
            <Field
              label="Setor"
              value={
                record.responsible_user?.setor ??
                responsaveis.find(
                  (person) =>
                    person.id === scope.sobreEmpresa.responsavelComercial,
                )?.setor
              }
            />
            <Field label="Criado por" value={record.created_by?.nome} />
            {showImport && (
              <>
                <Field
                  label="Analista DA · Importação"
                  value={responsibleNames(importacao?.analistaDA)}
                />
                <Field
                  label="Analista AE · Importação"
                  value={responsibleNames(importacao?.analistaAE)}
                />
              </>
            )}
            {showExport && (
              <>
                <Field
                  label="Analista DA · Exportação"
                  value={responsibleNames(exportacao?.analistaDA)}
                />
                <Field
                  label="Analista AE · Exportação"
                  value={responsibleNames(exportacao?.analistaAE)}
                />
              </>
            )}
          </Grid>
        </ViewCard>
      ),
    },
    {
      id: "assessoria-especial",
      icon: Handshake,
      label: "Assessoria especial",
      content: operationCards(
        <div className="grid gap-4">
          <Grid>
            <Field
              label="Analista AE — Importação"
              value={responsibleNames(importacao?.analistaAE)}
            />
          </Grid>
          <AdvisoryServiceView
            title="Assessoria de importação"
            service={importServices?.assessoria}
          />
        </div>,
        <div className="grid gap-4">
          <Grid>
            <Field
              label="Analista AE — Exportação"
              value={responsibleNames(exportacao?.analistaAE)}
            />
          </Grid>
          <AdvisoryServiceView
            title="Assessoria de exportação"
            service={exportServices?.assessoria}
          />
        </div>,
      ),
    },
    {
      id: "seguro-internacional",
      icon: BadgeCheck,
      label: "Seguro internacional",
      content: operationCards(
        <InsuranceServiceView
          title="Seguro de importação"
          service={importServices?.seguroInternacional}
        />,
        <InsuranceServiceView
          title="Seguro de exportação"
          service={exportServices?.seguroInternacional}
        />,
      ),
    },
    {
      id: "frete-internacional",
      icon: Globe2,
      label: "Frete internacional",
      content: operationCards(
        <InternationalFreightServiceView
          title="Frete internacional de importação"
          service={importServices?.freteInternacional}
        />,
        <InternationalFreightServiceView
          title="Frete internacional de exportação"
          service={exportServices?.freteInternacional}
        />,
      ),
    },
    {
      id: "despacho-aduaneiro",
      icon: FileBadge,
      label: "Despacho aduaneiro",
      content: (
        <div className="grid gap-4">
          <ViewCard icon={UsersRound} title="Analistas de despacho aduaneiro">
            <Grid>
              {showImport && importacao ? (
                <Field
                  label="Analista DA — Importação"
                  value={responsibleNames(importacao.analistaDA)}
                />
              ) : null}
              {showExport && exportacao ? (
                <Field
                  label="Analista DA — Exportação"
                  value={responsibleNames(exportacao.analistaDA)}
                />
              ) : null}
            </Grid>
          </ViewCard>

          {showImport && importacao ? (
            <ViewCard icon={ClipboardCheck} title="Exigências da importação">
              <Grid>
                <Field
                  choice
                  label="Necessidade de DTA"
                  value={text(importacao.necessidadeDta)}
                />
                <Field
                  choice
                  label="Necessidade de DTC"
                  value={text(importacao.necessidadeDtc)}
                />
                <Field
                  choice
                  label="Necessidade de LI/LPCO"
                  value={text(importacao.necessidadeLiLpco)}
                />
                <Field label="Anuências" value={list(importacao.anuencias)} />
                <Field
                  label="Outro órgão anuente"
                  value={text(importacao.outroOrgaoAnuente)}
                />
              </Grid>
            </ViewCard>
          ) : null}

          {operationCards(
            <ImportCustomsServicesView
              services={importServices}
              scope={scope}
            />,
            <ExportCustomsServicesView services={exportServices} />,
          )}
        </div>
      ),
    },
    {
      id: "frete-rodoviario",
      icon: Truck,
      label: "Frete rodoviário",
      content: operationCards(
        <RoadFreightServiceView
          title="Frete rodoviário de importação"
          service={importServices?.freteRodoviario}
        />,
        <RoadFreightServiceView
          title="Frete rodoviário de exportação"
          service={exportServices?.freteRodoviario}
        />,
      ),
    },
    {
      id: "financeiro",
      icon: WalletCards,
      label: "Financeiro",
      content: (
        <div className="grid gap-4">
          <ViewCard icon={Landmark} title="Informações financeiras da CASCO">
            <Grid>
              <Field
                label="Salário mínimo vigente"
                value={currency(salarioMinimo)}
              />
              <Field
                label="Dados bancários CASCO"
                value={account(ctaBancariaCasco)}
              />
            </Grid>
          </ViewCard>

          <ViewCard icon={WalletCards} title="Devolução de saldo ao cliente">
            <Grid>
              <Field label="Preferência de pagamento" value={payment} />
              {payment === "Transferência" || !scope.financeiro.preferencia ? (
                <Field
                  label="Dados bancários para devolução"
                  value={list(
                    (scope.financeiro.dadosBancariosClienteDevolucaoSaldo ?? [])
                      .map((conta) => account(conta))
                      .filter(Boolean) as string[],
                  )}
                />
              ) : null}
              {payment === "PIX" ? (
                <Field
                  label="Chave PIX para devolução"
                  value={text(scope.financeiro.chavePIXClienteDevolucaoSaldo)}
                />
              ) : null}
              <HighlightField
                label="Observações financeiras"
                value={text(scope.financeiro.observacoesFinanceiro)}
              />
            </Grid>
          </ViewCard>
        </div>
      ),
    },
  ];

  return (
    <ScopeViewTabs
      tabs={[
        ...tabs,
        {
          id: "anexos",
          icon: Paperclip,
          label: "Anexos",
          content: attachments,
        },
      ]}
      counts={{ "dados-cliente": contacts.length, anexos: attachmentCount }}
      summary={
        <ScopeSummary
          scope={scope}
          manager={manager}
          names={responsibleNames}
        />
      }
    />
  );
}

export default function ViewScope({ id }: { id: string }) {
  const router = useRouter();
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const {
    data: scopeResponse,
    isLoading: loadingScope,
    error: scopeError,
  } = useScope(id);
  const attachments = useScopeAttachments(scopeResponse ? id : null);

  const { data: metadata, isLoading: loadingPeople } = useScopeMetadata();

  async function exportScope(format: "pdf" | "excel") {
    const root = document.getElementById("scope-view-layout");
    if (!root || !scopeResponse) return;

    setExporting(format);
    setExportError(null);
    try {
      const company = companyOf(scopeResponse);
      const exportDocument = collectScopeExportDocument(
        root,
        "Escopo - " + (company.alias || company.name),
        [
          company.name,
          company.document,
          scopeResponse.created_by?.nome
            ? "Criado por " + scopeResponse.created_by.nome
            : null,
        ]
          .filter(Boolean)
          .join(" - "),
      );
      if (format === "pdf") await downloadScopePdf(exportDocument);
      else await downloadScopeExcel(exportDocument);
    } catch (error) {
      console.error("Falha ao exportar escopo", error);
      setExportError(
        "Não foi possível gerar o arquivo. Tente novamente ou atualize a página.",
      );
    } finally {
      setExporting(null);
    }
  }

  if (loadingScope) {
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <RotateCw className="h-4 w-4 animate-spin" />
          Carregando visualização...
        </div>
      </Card>
    );
  }

  if (scopeError || !scopeResponse?.draft) {
    return (
      <Card className="p-4">
        <p className="font-medium">Escopo não encontrado.</p>
        <Button className="mt-3" onClick={() => router.back()}>
          Voltar para escopos
        </Button>
      </Card>
    );
  }

  return (
    <div
      id="scope-view-layout"
      className="@container min-w-0 w-full bg-muted/30 print:bg-white"
    >
      <div className="mx-auto grid max-w-[1800px] min-w-0 grid-cols-1 gap-5 px-4 pt-4 pb-8 @lg:px-6 @lg:pt-6 @5xl:px-8 print:block print:p-0">
        <div className="-mx-4 -mt-4 -mb-5 bg-card px-4 pt-4 @lg:-mx-6 @lg:-mt-6 @lg:px-6 @lg:pt-6 @5xl:-mx-8 @5xl:px-8 print:m-0 print:p-0">
          <ScopeHeading
            record={scopeResponse}
            people={metadata?.responsaveis ?? []}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-lg text-foreground data-[state=open]:bg-muted"
                  aria-busy={Boolean(exporting)}
                  disabled={Boolean(exporting) || loadingPeople}
                >
                  {exporting ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Download />
                  )}
                  {exporting ? "Gerando…" : "Baixar"}
                  <ChevronDown
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>Exportar escopo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void exportScope("pdf")}>
                  <FileText />
                  Baixar PDF
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void exportScope("excel")}>
                  <FileSpreadsheet />
                  Baixar Excel (.xlsx)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </ScopeHeading>
          {exportError && (
            <p
              role="alert"
              className="pb-3 text-sm font-medium text-destructive print:hidden"
            >
              {exportError}
            </p>
          )}
        </div>
        <ScopeDetails
          record={scopeResponse}
          responsaveis={metadata?.responsaveis ?? []}
          attachmentCount={attachments.data?.items.length}
          attachments={
            <ScopeAttachments
              scopeId={id}
              resource={attachments}
              inlineUpload={scopeResponse.status === "published"}
            />
          }
        />
      </div>
    </div>
  );
}
