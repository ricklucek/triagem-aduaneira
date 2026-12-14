"use client";

import { FormEvent, useState } from "react";
import {
  Contact,
  Building2,
  ShieldCheck,
  Unlink,
  Link2,
  MapPin,
  PencilLine,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useSWR from "swr";
import {
  ConfirmRemoval,
  apiError,
  Check,
  Field,
  FormDialog,
  money,
  nullableText,
  text,
  type Removal,
} from "./preposto-catalog";
import { CredentialsSheet } from "./preposto-credentials";
import { Input } from "@/components/ui/input";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { prepostosApi } from "@/lib/api/services/prepostos";
import type {
  PrepostoAdmin,
  PrepostoContact,
  PrepostoCredential,
  PrepostoLocality,
  PrepostoTariff,
} from "@/lib/api/types/preposto-api";

export type EditorTab = "general" | "contacts" | "localities" | "credentials";
type Props = {
  initial: PrepostoAdmin | null;
  tab: EditorTab;
  localityId?: string;
  onClose: () => void;
  onChanged: () => Promise<void>;
};

type TariffContext = {
  locality: PrepostoLocality;
  tariff: PrepostoTariff | null;
};

export function PrepostoEditor({
  initial,
  tab,
  localityId,
  onClose,
  onChanged,
}: Props) {
  const toast = useToast();
  const [entity, setEntity] = useState<PrepostoAdmin | null>(initial);
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState<PrepostoContact | null | undefined>();
  const [locality, setLocality] = useState<
    PrepostoLocality | null | undefined
  >();
  const [tariff, setTariff] = useState<TariffContext | undefined>();

  const [catalog, setCatalog] = useState(false);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const [stale, setStale] = useState(false);
  const [selected, setSelected] = useState<string>(tab);
  const credentials = useSWR(
    selected === "localities" && entity?.localidades.length
      ? "prepostos:credentials"
      : null,
    () => prepostosApi.listCredentials({ ativo: true }),
  );
  const locations = entity?.localidades ?? [];
  const ordered = [...locations].sort(
    (a, b) => Number(b.id === localityId) - Number(a.id === localityId),
  );

  async function refresh() {
    if (!entity) return;
    await Promise.all([
      onChanged(),
      prepostosApi
        .get(entity.id)
        .then((updated) => {
          setEntity(updated);
          setStale(false);
        })
        .catch(() => setStale(true)),
    ]);
  }

  function remove(
    name: string,
    description: string,
    action: () => Promise<void>,
    unlink = false,
  ) {
    setRemoval({
      name,
      description,
      action: unlink ? "Desvincular" : "Excluir",
      submit: async () => {
        await action();
        toast.success(unlink ? "Vínculo removido." : "Registro excluído.");
        await refresh();
      },
    });
  }
  async function run(action: () => Promise<void>, message: string) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveGeneral(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      nome: text(form, "nome"),
      razao_social: nullableText(form, "razao_social"),
      ativo: form.get("ativo") === "on",
      observacoes: nullableText(form, "observacoes"),
    };
    await run(
      async () => {
        if (entity) {
          setEntity(await prepostosApi.update(entity.id, payload));
          await onChanged();
        } else {
          const created = await prepostosApi.create(payload);
          setEntity(created);
          await onChanged();
        }
      },
      entity
        ? "Dados do preposto atualizados."
        : "Preposto cadastrado. Complete os demais dados nas abas.",
    );
  }

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entity) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      nome: text(form, "nome"),
      email: nullableText(form, "email"),
      telefone: nullableText(form, "telefone"),
      whatsapp: nullableText(form, "whatsapp"),
      principal: form.get("principal") === "on",
    };
    await run(
      async () => {
        if (contact)
          await prepostosApi.updateContact(entity.id, contact.id, payload);
        else await prepostosApi.createContact(entity.id, payload);
        setContact(undefined);
        await refresh();
      },
      contact ? "Contato atualizado." : "Contato adicionado.",
    );
  }

  async function saveLocality(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entity) return;
    const form = new FormData(event.currentTarget);
    if (!form.has("atende_importacao") && !form.has("atende_exportacao")) {
      toast.error("Marque importação, exportação ou ambas para a localidade.");
      return;
    }
    const payload = {
      cidade: text(form, "cidade"),
      uf: nullableText(form, "uf")?.toUpperCase() ?? null,
      descricao_local: nullableText(form, "descricao_local"),
      tipo_local: nullableText(form, "tipo_local"),
      atende_importacao: form.get("atende_importacao") === "on",
      atende_exportacao: form.get("atende_exportacao") === "on",
      valor_importacao: decimal(form, "valor_importacao"),
      valor_exportacao: decimal(form, "valor_exportacao"),
      valor_importacao_descricao: nullableText(
        form,
        "valor_importacao_descricao",
      ),
      valor_exportacao_descricao: nullableText(
        form,
        "valor_exportacao_descricao",
      ),
      moeda: text(form, "moeda") || "BRL",
      observacoes: nullableText(form, "observacoes"),
    };
    await run(
      async () => {
        if (locality)
          await prepostosApi.updateLocality(entity.id, locality.id, payload);
        else await prepostosApi.createLocality(entity.id, payload);
        setLocality(undefined);
        await refresh();
      },
      locality ? "Localidade atualizada." : "Localidade adicionada.",
    );
  }

  async function saveTariff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entity || !tariff) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      codigo: text(form, "codigo"),
      operacao: text(form, "operacao") as "IMPORTACAO" | "EXPORTACAO",
      tipo: text(form, "tipo"),
      valor: decimal(form, "valor"),
      valor_descricao: nullableText(form, "valor_descricao"),
      condicao: nullableText(form, "condicao"),
      principal: form.get("principal") === "on",
      moeda: text(form, "moeda") || "BRL",
      ativo: form.get("ativo") === "on",
      observacoes: nullableText(form, "observacoes"),
    };
    await run(
      async () => {
        if (tariff.tariff) {
          await prepostosApi.updateTariff(
            entity.id,
            tariff.locality.id,
            tariff.tariff.id,
            payload,
          );
        } else {
          await prepostosApi.createTariff(
            entity.id,
            tariff.locality.id,
            payload,
          );
        }
        setTariff(undefined);
        await refresh();
      },
      tariff.tariff ? "Tarifa atualizada." : "Tarifa adicionada.",
    );
  }

  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open && !busy) onClose();
        }}
      >
        <SheetContent
          showCloseButton={!busy}
          className="w-full gap-0 bg-card sm:max-w-3xl"
        >
          <SheetHeader className="border-b p-5 pr-10">
            <SheetTitle className="flex items-center gap-2 wrap-anywhere">
              <Building2 className="size-5 shrink-0 text-action" />
              {entity?.nome ?? "Novo preposto"}
            </SheetTitle>
            <SheetDescription>
              {entity
                ? "Salve as alterações em cada seção."
                : "Cadastre o preposto para adicionar contatos, localidades e tarifas."}
            </SheetDescription>
          </SheetHeader>
          {stale ? (
            <div role="alert" className="space-y-3 p-5 text-sm">
              Não foi possível atualizar os dados deste preposto.{" "}
              <Button variant="outline" onClick={refresh}>
                Tentar novamente
              </Button>
            </div>
          ) : (
            <Tabs
              value={selected}
              onValueChange={setSelected}
              className="min-h-0 flex-1 gap-0"
            >
              <TabsList className="mx-3 my-3 grid w-auto max-sm:[&>button]:whitespace-normal max-sm:[&>button]:leading-tight max-sm:[&_svg]:hidden grid-cols-2 gap-1 bg-muted/60 group-data-[orientation=horizontal]/tabs:h-auto md:flex [&>button]:h-9 [&>button]:text-xs md:[&>button]:text-sm [&>button[data-state=active]]:text-action">
                <TabsTrigger value="general">
                  <Building2 />
                  Dados gerais
                </TabsTrigger>
                <TabsTrigger value="contacts" disabled={!entity}>
                  <Contact />
                  Contatos
                </TabsTrigger>
                <TabsTrigger value="localities" disabled={!entity}>
                  <MapPin />
                  Localidades e tarifas
                </TabsTrigger>
                <TabsTrigger value="credentials" disabled={!entity}>
                  <ShieldCheck />
                  Credenciados
                </TabsTrigger>
              </TabsList>
              <TabsContent
                value="general"
                forceMount
                className="min-h-0 overflow-y-auto px-4 pb-5 data-[state=inactive]:hidden"
              >
                <GeneralForm
                  key={entity?.id}
                  entity={entity}
                  busy={busy}
                  onSubmit={saveGeneral}
                />
              </TabsContent>
              <TabsContent
                value="contacts"
                className="min-h-0 overflow-y-auto px-4 pb-5"
              >
                <fieldset disabled={busy} className="min-w-0 space-y-3">
                  <SectionHeader
                    title={"Contatos (" + (entity?.contatos.length ?? 0) + ")"}
                    action="Adicionar contato"
                    onAction={() => setContact(null)}
                  />
                  {entity?.contatos.map((item) => (
                    <RecordCard
                      key={item.id}
                      title={item.nome}
                      description={
                        [
                          item.email,
                          item.telefone,
                          item.whatsapp && "WhatsApp: " + item.whatsapp,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Sem canais informados"
                      }
                      badges={item.principal ? ["Principal"] : []}
                      onEdit={() => setContact(item)}
                      onDelete={() =>
                        remove(
                          "o contato " + item.nome,
                          "Este contato será removido do cadastro de " +
                            entity.nome +
                            ".",
                          () => prepostosApi.removeContact(entity.id, item.id),
                        )
                      }
                    />
                  ))}
                  {!entity?.contatos.length && (
                    <EmptyState text="Nenhum contato cadastrado." />
                  )}
                </fieldset>
              </TabsContent>
              <TabsContent
                value="localities"
                className="min-h-0 overflow-y-auto px-4 pb-5"
              >
                <fieldset disabled={busy} className="min-w-0 space-y-4">
                  <SectionHeader
                    title={"Localidades (" + locations.length + ")"}
                    action="Adicionar localidade"
                    onAction={() => setLocality(null)}
                  />
                  {credentials.error && (
                    <p role="alert" className="text-sm">
                      Falha ao carregar credenciados.{" "}
                      <Button variant="outline" onClick={credentials.mutate}>
                        Tentar novamente
                      </Button>
                    </p>
                  )}
                  {entity &&
                    ordered.map((item) => (
                      <LocalityCard
                        key={item.id}
                        locality={item}
                        credentials={
                          credentials.isLoading || credentials.error
                            ? []
                            : (credentials.data?.items ?? [])
                        }
                        linked={entity.credenciados.filter((c) =>
                          c.localidade_ids.includes(item.id),
                        )}
                        onEdit={() => setLocality(item)}
                        onDelete={() =>
                          remove(
                            "a localidade " + item.cidade,
                            "As tarifas e os vínculos com credenciados deste local também serão removidos.",
                            () =>
                              prepostosApi.removeLocality(entity.id, item.id),
                          )
                        }
                        onNewTariff={() =>
                          setTariff({ locality: item, tariff: null })
                        }
                        onEditTariff={(selected) =>
                          setTariff({ locality: item, tariff: selected })
                        }
                        onDeleteTariff={(selected) =>
                          remove(
                            "a tarifa " + selected.codigo,
                            "A tarifa será removida de " + item.cidade + ".",
                            () =>
                              prepostosApi.removeTariff(
                                entity.id,
                                item.id,
                                selected.id,
                              ),
                          )
                        }
                        onLink={(id) =>
                          void run(async () => {
                            await prepostosApi.linkCredential(
                              entity.id,
                              item.id,
                              id,
                            );
                            await refresh();
                          }, "Credenciado vinculado.")
                        }
                        onUnlink={(c) =>
                          remove(
                            c.nome,
                            "Apenas o vínculo com " +
                              item.cidade +
                              " em " +
                              entity.nome +
                              " será removido. O cadastro permanecerá ativo.",
                            () =>
                              prepostosApi.unlinkCredential(
                                entity.id,
                                item.id,
                                c.id,
                              ),
                            true,
                          )
                        }
                      />
                    ))}
                  {!locations.length && (
                    <EmptyState text="Nenhuma localidade cadastrada." />
                  )}
                </fieldset>
              </TabsContent>
              <TabsContent
                value="credentials"
                className="min-h-0 space-y-3 overflow-y-auto px-4 pb-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">Vinculados a este preposto</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setCatalog(true)}
                  >
                    <ShieldCheck />
                    Gerenciar credenciados
                  </Button>
                </div>
                {entity?.credenciados.map((c) => (
                  <div
                    key={c.id}
                    className="space-y-1 rounded-xl bg-muted/55 p-4 text-sm wrap-anywhere"
                  >
                    <strong>{c.nome}</strong>
                    <p className="text-muted-foreground">
                      {[c.categoria, c.cpf_mascarado, c.registro_rfb]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p>
                      {locations
                        .filter((l) => c.localidade_ids.includes(l.id))
                        .map((l) =>
                          [l.cidade, l.uf, l.descricao_local]
                            .filter(Boolean)
                            .join(" / "),
                        )
                        .join(" · ")}
                    </p>
                  </div>
                ))}
                {!entity?.credenciados.length && (
                  <EmptyState text="Nenhum credenciado vinculado a este preposto." />
                )}
                <Button
                  variant="ghost"
                  className="text-action"
                  onClick={() => setSelected("localities")}
                >
                  <Link2 />
                  Vincular por localidade
                </Button>
              </TabsContent>
            </Tabs>
          )}
        </SheetContent>
      </Sheet>
      {catalog && (
        <CredentialsSheet
          onClose={() => setCatalog(false)}
          onChanged={refresh}
        />
      )}
      {removal && (
        <ConfirmRemoval request={removal} onClose={() => setRemoval(null)} />
      )}
      <ContactDialog
        value={contact}
        open={contact !== undefined}
        busy={busy}
        onOpenChange={(next) => {
          if (!next) setContact(undefined);
        }}
        onSubmit={saveContact}
      />
      <LocalityDialog
        value={locality}
        open={locality !== undefined}
        busy={busy}
        onOpenChange={(next) => {
          if (!next) setLocality(undefined);
        }}
        onSubmit={saveLocality}
      />
      <TariffDialog
        context={tariff}
        open={tariff !== undefined}
        busy={busy}
        onOpenChange={(next) => {
          if (!next) setTariff(undefined);
        }}
        onSubmit={saveTariff}
      />
    </>
  );
}

function GeneralForm({
  entity,
  busy,
  onSubmit,
}: {
  entity: PrepostoAdmin | null;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl bg-muted/55 p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nome *">
          <Input name="nome" defaultValue={entity?.nome || ""} required />
        </Field>
        <Field label="Razão social">
          <Input
            name="razao_social"
            defaultValue={entity?.razao_social || ""}
          />
        </Field>
      </div>
      <Check
        name="ativo"
        label="Preposto ativo"
        defaultChecked={entity?.ativo ?? true}
      />
      <Field label="Observações">
        <Textarea
          name="observacoes"
          defaultValue={entity?.observacoes || ""}
          rows={5}
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {busy
          ? "Salvando..."
          : entity
            ? "Salvar dados gerais"
            : "Criar e continuar"}
      </Button>
    </form>
  );
}

function ContactDialog({
  value,
  open,
  busy,
  onOpenChange,
  onSubmit,
}: {
  value: PrepostoContact | null | undefined;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={value ? "Editar contato" : "Novo contato"}
      description="Informe os canais usados na operação."
      busy={busy}
      onSubmit={onSubmit}
    >
      <Field label="Nome *">
        <Input name="nome" defaultValue={value?.nome || ""} required />
      </Field>
      <Field label="E-mail">
        <Input name="email" type="email" defaultValue={value?.email || ""} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefone">
          <Input name="telefone" defaultValue={value?.telefone || ""} />
        </Field>
        <Field label="WhatsApp">
          <Input name="whatsapp" defaultValue={value?.whatsapp || ""} />
        </Field>
      </div>
      <Check
        name="principal"
        label="Contato principal"
        defaultChecked={value?.principal ?? false}
      />
    </FormDialog>
  );
}

function LocalityDialog({
  value,
  open,
  busy,
  onOpenChange,
  onSubmit,
}: {
  value: PrepostoLocality | null | undefined;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={value ? "Editar localidade" : "Nova localidade"}
      description="Configure operações e valores-base por local de entrada."
      busy={busy}
      onSubmit={onSubmit}
      wide
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
        <Field label="Cidade *">
          <Input name="cidade" defaultValue={value?.cidade || ""} required />
        </Field>
        <Field label="UF">
          <Input name="uf" maxLength={2} defaultValue={value?.uf || ""} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Descrição do local">
          <Input
            name="descricao_local"
            defaultValue={value?.descricao_local || ""}
          />
        </Field>
        <Field label="Tipo">
          <select
            name="tipo_local"
            defaultValue={value?.tipo_local || ""}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="">Selecione</option>
            {["CIDADE", "PORTO", "AEROPORTO", "CLIA", "FRONTEIRA"].map(
              (option) => (
                <option key={option}>{option}</option>
              ),
            )}
          </select>
        </Field>
      </div>
      <div className="flex flex-wrap gap-6">
        <Check
          name="atende_importacao"
          label="Atende importação"
          defaultChecked={value?.atende_importacao ?? true}
        />
        <Check
          name="atende_exportacao"
          label="Atende exportação"
          defaultChecked={value?.atende_exportacao ?? false}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor-base de importação">
          <Input
            name="valor_importacao"
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]+)?"
            title="Use um valor sem separador de milhar, por exemplo 1250,50."
            defaultValue={value?.valor_importacao ?? ""}
          />
        </Field>
        <Field label="Descrição do valor de importação">
          <Input
            name="valor_importacao_descricao"
            defaultValue={value?.valor_importacao_descricao || ""}
          />
        </Field>
        <Field label="Valor-base de exportação">
          <Input
            name="valor_exportacao"
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]+)?"
            title="Use um valor sem separador de milhar, por exemplo 1250,50."
            defaultValue={value?.valor_exportacao ?? ""}
          />
        </Field>
        <Field label="Descrição do valor de exportação">
          <Input
            name="valor_exportacao_descricao"
            defaultValue={value?.valor_exportacao_descricao || ""}
          />
        </Field>
      </div>
      <Field label="Moeda">
        <Input name="moeda" defaultValue={value?.moeda || "BRL"} />
      </Field>
      <Field label="Observações">
        <Textarea name="observacoes" defaultValue={value?.observacoes || ""} />
      </Field>
    </FormDialog>
  );
}

function TariffDialog({
  context,
  open,
  busy,
  onOpenChange,
  onSubmit,
}: {
  context: TariffContext | undefined;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const value = context?.tariff;
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={value ? "Editar tarifa" : "Nova tarifa condicional"}
      description="Tarifa desta localidade. Somente tarifas ativas aparecem no formulário de escopo."
      busy={busy}
      onSubmit={onSubmit}
      wide
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input name="codigo" defaultValue={value?.codigo || ""} required />
        </Field>
        <Field label="Tipo *">
          <Input
            name="tipo"
            defaultValue={value?.tipo || "CONDICIONAL"}
            required
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Operação *">
          <select
            name="operacao"
            defaultValue={
              value?.operacao ||
              (context?.locality.atende_exportacao &&
              !context.locality.atende_importacao
                ? "EXPORTACAO"
                : "IMPORTACAO")
            }
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="IMPORTACAO">Importação</option>
            <option value="EXPORTACAO">Exportação</option>
          </select>
        </Field>
        <Field label="Condição">
          <Input
            name="condicao"
            defaultValue={value?.condicao || ""}
            placeholder="Ex.: carga excedente ou cliente específico"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Valor">
          <Input
            name="valor"
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]+)?"
            title="Use um valor sem separador de milhar, por exemplo 1250,50."
            defaultValue={value?.valor ?? ""}
          />
        </Field>
        <Field label="Descrição do valor">
          <Input
            name="valor_descricao"
            defaultValue={value?.valor_descricao || ""}
          />
        </Field>
        <Field label="Moeda">
          <Input name="moeda" defaultValue={value?.moeda || "BRL"} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-6">
        <Check
          name="principal"
          label="Tarifa principal"
          defaultChecked={value?.principal ?? false}
        />
        <Check
          name="ativo"
          label="Tarifa ativa"
          defaultChecked={value?.ativo ?? true}
        />
      </div>
      <Field label="Observações">
        <Textarea name="observacoes" defaultValue={value?.observacoes || ""} />
      </Field>
    </FormDialog>
  );
}

function LocalityCard({
  locality,
  credentials,
  linked,
  onEdit,
  onDelete,
  onNewTariff,
  onEditTariff,
  onDeleteTariff,
  onLink,
  onUnlink,
}: {
  locality: PrepostoLocality;
  credentials: PrepostoCredential[];
  linked: PrepostoAdmin["credenciados"];
  onEdit: () => void;
  onDelete: () => void;
  onNewTariff: () => void;
  onEditTariff: (tariff: PrepostoTariff) => void;
  onDeleteTariff: (tariff: PrepostoTariff) => void;
  onLink: (id: string) => void;
  onUnlink: (credential: PrepostoAdmin["credenciados"][number]) => void;
}) {
  const [choice, setChoice] = useState("");
  const available = credentials.filter(
    (c) => c.ativo && !linked.some((l) => l.id === c.id),
  );
  const current = available.some((c) => c.id === choice) ? choice : "";
  const label = [locality.cidade, locality.uf].filter(Boolean).join(" / ");
  return (
    <article className="space-y-4 rounded-xl bg-muted/55 p-4 text-sm wrap-anywhere">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="flex items-center gap-2 font-semibold">
            <MapPin className="size-4 shrink-0 text-action" />
            {label}
          </h4>
          <p className="mt-1 text-muted-foreground">
            {[locality.tipo_local, locality.descricao_local]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex shrink-0">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={"Editar localidade " + label}
            onClick={onEdit}
          >
            <PencilLine />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive"
            aria-label={"Excluir localidade " + label}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {locality.atende_importacao && (
          <p className="rounded-lg bg-card p-3">
            <span className="block text-xs text-muted-foreground">
              Importação · valor-base
            </span>
            {money(
              locality.valor_importacao,
              locality.moeda,
              locality.valor_importacao_descricao,
            )}
          </p>
        )}
        {locality.atende_exportacao && (
          <p className="rounded-lg bg-card p-3">
            <span className="block text-xs text-muted-foreground">
              Exportação · valor-base
            </span>
            {money(
              locality.valor_exportacao,
              locality.moeda,
              locality.valor_exportacao_descricao,
            )}
          </p>
        )}
      </div>
      {locality.observacoes && (
        <p className="text-muted-foreground">{locality.observacoes}</p>
      )}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <section className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="font-semibold">Tarifas</h5>
            <Button size="sm" variant="outline" onClick={onNewTariff}>
              <Plus />
              Nova tarifa
            </Button>
          </div>
          {locality.tarifas.map((t) => (
            <div key={t.id} className="rounded-lg bg-card p-3">
              <div className="flex items-center justify-between gap-1">
                <strong className="font-medium">{t.codigo}</strong>
                <div className="flex shrink-0">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Editar tarifa " + t.codigo}
                    onClick={() => onEditTariff(t)}
                  >
                    <PencilLine />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive"
                    aria-label={"Excluir tarifa " + t.codigo}
                    onClick={() => onDeleteTariff(t)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              <p>{t.condicao || t.tipo}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.operacao === "IMPORTACAO" ? "Importação" : "Exportação"}
                {t.principal ? " · Principal" : ""}
                {t.ativo ? "" : " · Inativa"}
              </p>
              <p className="font-medium">
                {money(t.valor, t.moeda, t.valor_descricao)}
              </p>
            </div>
          ))}
          {!locality.tarifas.length && (
            <p className="text-muted-foreground">Sem tarifas adicionais.</p>
          )}
        </section>
        <section className="min-w-0 space-y-2">
          <h5 className="flex min-h-8 items-center font-semibold">
            Credenciados nesta localidade
          </h5>
          {linked.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-card p-3"
            >
              <div>
                <p className="font-medium">{c.nome}</p>
                <p className="text-xs text-muted-foreground">
                  {[c.cpf_mascarado, c.registro_rfb]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={"Desvincular " + c.nome}
                onClick={() => onUnlink(c)}
              >
                <Unlink />
              </Button>
            </div>
          ))}
          <select
            aria-label={"Credenciado em " + label}
            className="h-9 w-full truncate rounded-lg border bg-card px-2"
            value={current}
            onChange={(e) => setChoice(e.target.value)}
            disabled={!available.length}
          >
            <option value="">
              {available.length
                ? "Selecione um credenciado"
                : "Nenhum disponível"}
            </option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
                {c.registro_rfb ? " · " + c.registro_rfb : ""}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            disabled={!current}
            onClick={() => {
              onLink(current);
              setChoice("");
            }}
          >
            <Link2 />
            Vincular
          </Button>
        </section>
      </div>
    </article>
  );
}
function RecordCard({
  title,
  description,
  badges,
  onEdit,
  onDelete,
}: {
  title: string;
  description: string;
  badges: string[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-2 rounded-xl wrap-anywhere bg-muted/55 p-4">
      <div>
        <div className="flex flex-wrap items-center gap-2 font-medium">
          <UserRound className="size-4" /> {title}
          {badges.map((badge) => (
            <Badge key={badge} variant="secondary">
              {badge}
            </Badge>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex shrink-0">
        <Button
          aria-label={"Editar contato " + title}
          variant="ghost"
          size="icon"
          onClick={onEdit}
        >
          <PencilLine />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive"
          aria-label={"Excluir contato " + title}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{title}</h3>
      <Button size="sm" onClick={onAction}>
        <Plus /> {action}
      </Button>
    </div>
  );
}
function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-dashed p-5 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
function decimal(form: FormData, name: string) {
  const value = text(form, name).replace(",", ".");
  return value ? Number(value) : null;
}
