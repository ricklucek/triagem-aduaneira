"use client";
import { FormEvent, useState } from "react";
import useSWR from "swr";
import { Ban, Pencil, Plus, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { normalize } from "@/components/scope/directory/model";
import { prepostosApi } from "@/lib/api/services/prepostos";
import type { PrepostoCredential } from "@/lib/api/types/preposto-api";
import {
  apiError,
  ConfirmRemoval,
  Status,
  Check,
  Field,
  FormDialog,
  nullableText,
  text,
} from "./preposto-catalog";

function maskCpf(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 11
    ? "***." + digits.slice(3, 6) + "." + digits.slice(6, 9) + "-**"
    : null;
}

export function CredentialsSheet({
  onClose,
  onChanged,
}: {
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { data, error, isLoading, mutate } = useSWR(
    "settings:credenciados",
    () => prepostosApi.listCredentials(),
  );
  const [search, setSearch] = useState("");
  const [credential, setCredential] = useState<
    PrepostoCredential | null | undefined
  >();
  const [deactivate, setDeactivate] = useState<PrepostoCredential | null>(null);
  const [busy, setBusy] = useState(false);
  const term = normalize(search.trim());
  const results =
    data?.items.filter((c) =>
      [c.nome, c.registro_rfb, c.categoria].some(
        (s) => s && normalize(s).includes(term),
      ),
    ) ?? [];
  async function refresh() {
    await Promise.all([mutate(), onChanged()]);
  }
  async function saveCredential(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      nome: text(form, "nome"),
      cpf: text(form, "cpf"),
      registro_rfb: nullableText(form, "registro_rfb"),
      categoria: text(form, "categoria") || "DESPACHANTE",
      ativo: form.get("ativo") === "on",
      observacoes: nullableText(form, "observacoes"),
    };
    setBusy(true);
    try {
      if (credential)
        await prepostosApi.updateCredential(credential.id, payload);
      else await prepostosApi.createCredential(payload);
      setCredential(undefined);
      setSearch("");
      toast.success(
        credential ? "Credenciado atualizado." : "Credenciado cadastrado.",
      );
      await refresh();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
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
          className="w-full gap-0 bg-card sm:max-w-2xl"
          showCloseButton={!busy}
        >
          <SheetHeader className="border-b p-5 pr-10">
            <SheetTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-action" />
              Credenciados
            </SheetTitle>
            <SheetDescription>
              Despachantes e ajudantes de toda a organização. Para vinculá-los,
              abra Localidades e tarifas no preposto.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-wrap items-center gap-2 border-b p-4">
            <div className="relative min-w-0 basis-full sm:flex-1">
              <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                className="pl-9"
                type="search"
                aria-label="Buscar credenciados"
                placeholder="Nome, registro RFB ou categoria"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              disabled={!!error || isLoading}
              onClick={() => setCredential(null)}
            >
              <Plus />
              Novo credenciado
            </Button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {error ? (
              <div role="alert">
                Falha ao carregar os credenciados.{" "}
                <Button variant="outline" onClick={mutate}>
                  Tentar novamente
                </Button>
              </div>
            ) : isLoading ? (
              <p role="status">Carregando credenciados…</p>
            ) : !results.length ? (
              <p>Nenhum credenciado encontrado.</p>
            ) : (
              results.map((item) => (
                <article
                  key={item.id}
                  className="space-y-2 rounded-xl bg-muted/55 p-4 wrap-anywhere"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{item.nome}</strong>
                    <Status active={item.ativo} />
                  </div>
                  <p className="text-muted-foreground">
                    {[
                      item.categoria === "AJUDANTE"
                        ? "Ajudante"
                        : "Despachante",
                      item.registro_rfb && "RFB " + item.registro_rfb,
                      maskCpf(item.cpf),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="flex flex-wrap justify-end gap-1">
                    {item.ativo && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeactivate(item)}
                        aria-label={"Inativar " + item.nome}
                      >
                        <Ban />
                        Inativar
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCredential(item)}
                      aria-label={"Editar " + item.nome}
                    >
                      <Pencil />
                      Editar
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
      {deactivate && (
        <ConfirmRemoval
          onClose={() => setDeactivate(null)}
          request={{
            action: "Inativar",
            name: deactivate.nome,
            description:
              "Todos os vínculos deste credenciado serão desativados em todas as localidades da organização. Reativar o cadastro não restaura os vínculos.",
            submit: async () => {
              await prepostosApi.removeCredential(deactivate.id);
              toast.success("Credenciado inativado.");
              await refresh();
            },
          }}
        />
      )}
      <CredentialDialog
        value={credential}
        open={credential !== undefined}
        onOpenChange={(open) => {
          if (!open && !busy) setCredential(undefined);
        }}
        busy={busy}
        onSubmit={saveCredential}
      />
    </>
  );
}
function CredentialDialog({
  value,
  open,
  busy,
  onOpenChange,
  onSubmit,
}: {
  value: PrepostoCredential | null | undefined;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={value ? "Editar credenciado" : "Novo credenciado"}
      description="O CPF completo fica restrito à área administrativa."
      busy={busy}
      onSubmit={onSubmit}
    >
      <Field label="Nome *">
        <Input name="nome" defaultValue={value?.nome || ""} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CPF *">
          <Input
            name="cpf"
            inputMode="numeric"
            defaultValue={value?.cpf || ""}
            required
          />
        </Field>
        <Field label="Registro RFB">
          <Input name="registro_rfb" defaultValue={value?.registro_rfb || ""} />
        </Field>
      </div>
      <Field label="Categoria">
        <select
          name="categoria"
          defaultValue={value?.categoria || "DESPACHANTE"}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="DESPACHANTE">Despachante</option>
          <option value="AJUDANTE">Ajudante</option>
        </select>
      </Field>
      {value?.ativo ? (
        <input type="hidden" name="ativo" value="on" />
      ) : (
        <Check name="ativo" label="Credenciado ativo" defaultChecked={!value} />
      )}
      {value?.ativo === false && (
        <p className="text-sm text-muted-foreground">
          Depois de reativar, confira os vínculos nas localidades.
        </p>
      )}
      <Field label="Observações">
        <Textarea name="observacoes" defaultValue={value?.observacoes || ""} />
      </Field>
    </FormDialog>
  );
}
