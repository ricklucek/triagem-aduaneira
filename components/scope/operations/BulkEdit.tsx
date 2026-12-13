"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ListChecks,
  Loader2,
  Search,
  UserRound,
} from "lucide-react";
import useSWR from "swr";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useBulkScopeUpdateOptions } from "@/lib/api/hooks/use-scope-api";
import { usersApi } from "@/lib/api/services/users";
import { scopeApi } from "@/lib/api/services/scopes";
import type {
  BulkScopeUpdateField,
  BulkScopeUpdatePreview,
} from "@/lib/api/types/scope-api";
import { cnpj, normalize } from "../directory/model";
import {
  applyPreview,
  exclusion,
  MAX_SELECTION,
  skipReason,
  type BulkRow,
  type Outcome,
} from "./bulk-update";

function Impact({
  rows,
  preview,
  outcome,
}: {
  rows: BulkRow[];
  preview: BulkScopeUpdatePreview;
  outcome: Outcome | null;
}) {
  const changes = new Map(
    preview.changes.map((change) => [change.scopeId, change]),
  );
  const skipped = new Map(
    (outcome?.skipped ?? preview.skipped).map((item) => [
      item.scopeId,
      skipReason(item),
    ]),
  );
  const pending = new Set(outcome?.pending);
  const uncertain = new Set(outcome?.uncertain);
  const updated = new Set(outcome?.updated);
  const total = outcome ? updated.size : changes.size;
  const ignored = skipped.size + rows.filter(exclusion).length;
  const counts = [
    ["Selecionados", rows.length],
    [outcome ? "Atualizados" : "A alterar", total],
    ["Ignorados", ignored],
    ...(uncertain.size ? [["Sem confirmação", uncertain.size]] : []),
    ...(pending.size ? [["Não enviados", pending.size]] : []),
  ] as const;
  return (
    <>
      <dl className="flex flex-wrap gap-2">
        {counts.map(([label, count]) => (
          <div key={label} className="flex-1 rounded-xl bg-muted/60 px-3 py-2">
            <dt className="text-xs whitespace-nowrap text-muted-foreground">
              {label}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <div
        className="divide-y rounded-xl border px-3"
        aria-label="Impactos por escopo"
        role="list"
      >
        {rows.map((row) => {
          const change = changes.get(row.id);
          const reason = exclusion(row) ?? skipped.get(row.id);
          return (
            <div
              key={row.id}
              role="listitem"
              className="grid items-center gap-2 py-3 text-sm wrap-anywhere sm:grid-cols-[1.1fr_1fr] sm:gap-5"
            >
              <div>
                <p className="font-semibold">
                  {row.client || change?.clientName || "Sem razão social"}
                </p>
                {row.alias && (
                  <p className="text-muted-foreground">{row.alias}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {cnpj(row.cnpj || change?.clientCnpj)}
                </p>
              </div>
              {reason ? (
                <span className="text-muted-foreground">
                  Ignorado · {reason}
                </span>
              ) : pending.has(row.id) ? (
                <span>Não enviado</span>
              ) : uncertain.has(row.id) ? (
                <span className="text-destructive">Sem confirmação</span>
              ) : (
                change && (
                  <div className="flex flex-wrap items-center gap-2">
                    {outcome && updated.has(row.id) && (
                      <CheckCircle2
                        aria-label="Atualizado"
                        className="size-4 text-emerald-600 dark:text-emerald-400"
                      />
                    )}
                    <span className="text-muted-foreground">
                      <span className="sr-only">Antes: </span>
                      {change.fromUsers.map((u) => u.name).join(", ") ||
                        "Não atribuído"}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                    <strong>
                      <span className="sr-only">Depois: </span>
                      {change.toUser.name}
                    </strong>
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function BulkEdit({
  rows,
  onClose,
}: {
  rows: BulkRow[];
  onClose: (executed: boolean) => void;
}) {
  const options = useBulkScopeUpdateOptions();
  const people = useSWR("users:responsibles", usersApi.listResponsibles);
  const [field, setField] = useState<BulkScopeUpdateField | "">("");
  const [target, setTarget] = useState("");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<BulkScopeUpdatePreview | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [processed, setProcessed] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const sending = useRef(false);
  const option = options.data?.fields.find((f) => f.value === field);
  const eligible = rows.filter((row) => !exclusion(row));
  const users = (people.data ?? []).filter(
    (u) =>
      u.ativo &&
      u.tags.some((t) => t.active && t.code === option?.requiredTagCode),
  );
  const matches = users.filter((u) =>
    normalize(u.nome + " " + u.email).includes(normalize(query.trim())),
  );
  const person = users.find((u) => u.id === target);
  const busy = reviewing || (processed !== null && !outcome);
  const canReview =
    !!person &&
    !!field &&
    eligible.length > 0 &&
    rows.length <= MAX_SELECTION &&
    !busy;
  const canApply =
    !!preview?.changes.length &&
    confirmation.trim().toUpperCase() === "ALTERAR" &&
    !busy &&
    !outcome;

  async function review() {
    if (!field || !canReview) return;
    setError("");
    setReviewing(true);
    try {
      const result = await scopeApi.previewBulkScopeUpdate({
        field,
        targetUserId: target,
        scopeIds: eligible.map((row) => row.id),
      });
      setPreview(result);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível revisar a alteração.",
      );
    } finally {
      setReviewing(false);
    }
  }
  async function apply() {
    if (!preview || !canApply || sending.current) return;
    sending.current = true;
    setProcessed(0);
    setError("");
    try {
      setOutcome(await applyPreview(preview, setProcessed));
    } catch {
      setProcessed(null);
      setConfirmation("");
      setError("Não foi possível iniciar a alteração.");
    } finally {
      sending.current = false;
    }
  }
  const title = outcome
    ? outcome.uncertain.length
      ? "Alteração interrompida"
      : "Alteração concluída"
    : processed !== null
      ? "Aplicando alterações"
      : preview
        ? "Revisar impactos"
        : "Alteração em massa";
  const back = () => {
    setConfirmation("");
    setPreview(null);
    setError("");
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose(!!outcome);
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className="max-h-[92dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-3xl"
      >
        <DialogHeader className="gap-2 border-b p-4 pr-10 text-left sm:px-6 sm:pr-10">
          <DialogTitle
            className="flex items-center gap-2 text-lg font-semibold"
            aria-live="polite"
          >
            <ListChecks className="size-5 shrink-0 text-action" />
            {title}
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {preview ? (
              <>
                {preview.fieldLabel} ·{" "}
                <strong className="text-foreground">
                  {preview.targetUser.name}
                </strong>
              </>
            ) : (
              <>
                {rows.length}{" "}
                {rows.length === 1
                  ? "escopo selecionado"
                  : "escopos selecionados"}{" "}
                · Somente publicados podem ser alterados.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <div
          key={title}
          className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 text-sm sm:px-6"
        >
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {!preview ? (
            options.error || people.error ? (
              <div role="alert">
                Não foi possível carregar as opções.
                <Button
                  variant="outline"
                  className="ml-2"
                  onClick={() => {
                    void options.mutate();
                    void people.mutate();
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : options.isLoading || people.isLoading ? (
              <p role="status">Carregando atribuições…</p>
            ) : (
              <fieldset disabled={reviewing} className="min-w-0 space-y-4">
                {eligible.length < rows.length && (
                  <p className="rounded-lg bg-muted p-3">
                    Fora da alteração: {rows.length - eligible.length} de{" "}
                    {rows.length} (rascunhos ou inativos).
                  </p>
                )}
                <div>
                  <label
                    htmlFor="bulk-field"
                    className="mb-2 block font-semibold"
                  >
                    Campo a substituir
                  </label>
                  <select
                    id="bulk-field"
                    value={field}
                    className="h-10 w-full rounded-lg border bg-background px-3"
                    onChange={(event) => {
                      setField(event.target.value as BulkScopeUpdateField);
                      setTarget("");
                      setQuery("");
                      setError("");
                    }}
                  >
                    <option value="">Selecione uma atribuição</option>
                    {options.data?.fields.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                {option && (
                  <div className="space-y-2">
                    <label
                      htmlFor="bulk-search"
                      className="flex items-center gap-2 font-semibold"
                    >
                      <UserRound className="size-4 text-action" />
                      Novo responsável
                    </label>
                    {option.operation && (
                      <p className="text-muted-foreground">
                        Esta pessoa substituirá todos os analistas desse campo
                        apenas na{" "}
                        {option.operation === "IMPORTACAO"
                          ? "importação"
                          : "exportação"}
                        .
                      </p>
                    )}
                    {users.length ? (
                      <>
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                          <Input
                            id="bulk-search"
                            type="search"
                            className="pl-9"
                            placeholder="Buscar por nome ou e-mail"
                            value={query}
                            onChange={(e) => {
                              setQuery(e.target.value);
                              setTarget("");
                              setError("");
                            }}
                          />
                        </div>
                        <div className="max-h-64 divide-y overflow-y-auto rounded-xl border">
                          {matches.map((u) => (
                            <label
                              key={u.id}
                              className="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted/50 has-checked:bg-action/5"
                            >
                              <input
                                type="radio"
                                name="bulk-target"
                                checked={target === u.id}
                                onChange={() => {
                                  setTarget(u.id);
                                  setError("");
                                }}
                              />
                              <span className="min-w-0 wrap-anywhere">
                                <strong>{u.nome}</strong>{" "}
                                <span className="block text-xs text-muted-foreground">
                                  {u.email}
                                </span>
                              </span>
                            </label>
                          ))}
                          {!matches.length && (
                            <p className="p-3 text-muted-foreground">
                              Nenhuma pessoa encontrada.
                            </p>
                          )}
                        </div>
                      </>
                    ) : (
                      <p role="status">
                        Nenhum usuário ativo com o perfil necessário para este
                        campo.
                      </p>
                    )}
                  </div>
                )}
              </fieldset>
            )
          ) : processed !== null && !outcome ? (
            <div role="status">
              <p>
                Processados: {processed} de {preview.changes.length}. Aguarde a
                conclusão para sair.
              </p>
              <progress
                className="mt-3 w-full accent-casco-red"
                value={processed}
                max={preview.changes.length}
              />
            </div>
          ) : (
            <>
              {outcome?.uncertain.length ? (
                <div role="alert" className="rounded-xl bg-destructive/10 p-3">
                  <p className="font-semibold">{outcome.error}</p>
                  Confira os escopos sem confirmação no histórico antes de
                  tentar novamente.{" "}
                  {outcome.pending.length > 0 &&
                    "Os lotes seguintes não foram enviados."}
                </div>
              ) : null}
              {!outcome && (
                <p className="flex gap-2 rounded-xl bg-muted/60 p-3">
                  <AlertTriangle className="size-4 shrink-0 text-amber-600" />
                  {preview.changes.length
                    ? "Cada escopo alterado receberá uma nova versão publicada."
                    : "Nenhum escopo será alterado. Confira os motivos abaixo."}
                </p>
              )}
              <Impact rows={rows} preview={preview} outcome={outcome} />
            </>
          )}
        </div>
        <DialogFooter className="gap-3 border-t p-4 sm:flex-wrap sm:items-center sm:px-6">
          {outcome ? (
            <Button onClick={() => onClose(true)}>Voltar à lista</Button>
          ) : processed !== null ? (
            <Button disabled>
              <Loader2 className="animate-spin" />
              Aplicando…
            </Button>
          ) : preview ? (
            <>
              <Button variant="ghost" onClick={back} className="sm:mr-auto">
                <ArrowLeft /> Ajustar alteração
              </Button>
              {preview.changes.length > 0 && (
                <>
                  <label className="flex items-center justify-between gap-2 text-sm max-sm:order-last">
                    <span>
                      Digite <strong>ALTERAR</strong>
                    </span>
                    <Input
                      autoComplete="off"
                      className="w-28"
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                    />
                  </label>
                  <Button disabled={!canApply} onClick={apply}>
                    Aplicar alterações ({preview.changes.length})
                  </Button>
                </>
              )}
            </>
          ) : (
            <>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => onClose(false)}
              >
                Voltar à seleção
              </Button>
              <Button disabled={!canReview} onClick={review}>
                {reviewing ? <Loader2 className="animate-spin" /> : null}
                Revisar impactos <ArrowRight />
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
