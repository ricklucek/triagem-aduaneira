import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import useSWR from "swr";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { scopeTime } from "@/components/layout/scopes/view/scope-display";
import { auditApi } from "@/lib/api/services/audit";
import type { AuditChange, AuditEvent } from "@/lib/api/types/audit-api";
import { actionLabel, fieldLabel, changeValue } from "./history-model";

function Value({ label, value }: { label: string; value: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="min-w-0 rounded-lg bg-card p-3">
      <div className="mb-1 text-xs text-muted-foreground">{label}</div>
      <div className="text-sm whitespace-pre-wrap wrap-anywhere">
        {value.length > 600 && !expanded ? value.slice(0, 600) + "…" : value}
      </div>
      {value.length > 600 && (
        <button
          type="button"
          aria-expanded={expanded}
          className="mt-2 text-xs font-semibold text-action"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Recolher" : "Ver valor completo"}
        </button>
      )}
    </div>
  );
}

function ChangeCard({
  change,
  deleted,
}: {
  change: AuditChange;
  deleted: boolean;
}) {
  const [max, setMax] = useState(15);
  // Uma criação ou exclusão pode vir como um único snapshot ("value").
  const fields =
    change.changedFields.length === 1 && change.changedFields[0] === "value"
      ? Object.keys({ ...change.before, ...change.after })
      : change.changedFields;
  return (
    <section className="min-w-0 rounded-2xl bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold wrap-anywhere">
          {change.label}
        </h3>
        {change.scopeId && !deleted && (
          <Link
            className="inline-flex items-center gap-1 text-sm font-medium text-action hover:underline"
            href={"/scope/view/" + change.scopeId}
          >
            Ver escopo
            <ArrowUpRight className="size-4" />
          </Link>
        )}
      </div>
      {!fields.length && (
        <p className="mt-2 text-sm text-muted-foreground">
          Nenhuma alteração de campo registrada.
        </p>
      )}
      {fields.slice(0, max).map((field) => (
        <div
          key={field}
          className="mt-3 rounded-xl bg-zinc-100 p-3 dark:bg-white/[0.06]"
        >
          <h4 className="mb-2 text-sm font-medium wrap-anywhere">
            {fieldLabel(field)}
          </h4>
          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            <Value label="Antes" value={changeValue(change.before, field)} />
            <Value label="Depois" value={changeValue(change.after, field)} />
          </div>
        </div>
      ))}
      {fields.length > max && (
        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => setMax(max + 15)}
        >
          Mostrar mais campos ({fields.length - max})
        </Button>
      )}
    </section>
  );
}

export function EventDetails({
  event,
  admin,
  close,
  onReverted,
}: {
  event: AuditEvent;
  admin: boolean;
  close: () => void;
  onReverted: (event: AuditEvent) => void;
}) {
  const [analyze, setAnalyze] = useState(false);
  const { data, error, isLoading, mutate } = useSWR(
    "audit:detail:" + event.id,
    () => auditApi.getEvent(event.id),
  );
  const detail = data?.id === event.id && !error ? data : null;
  const reversible = admin && detail?.reversible && !detail.reversed;
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !analyze) close();
      }}
    >
      <SheetContent className="w-full gap-0 sm:max-w-3xl">
        <SheetHeader className="border-b bg-card px-5 py-5 pr-12">
          <SheetTitle className="wrap-anywhere">{event.title}</SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {scopeTime(event.createdAt)} ·{" "}
            {event.actor.name || event.actor.email || "Sistema"}
          </SheetDescription>
        </SheetHeader>
        {isLoading ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" />
            Carregando detalhes…
          </p>
        ) : !detail ? (
          <div role="alert" className="grid justify-items-start gap-3 p-5">
            Não foi possível abrir o evento.
            <Button variant="outline" onClick={() => void mutate()}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="secondary">{actionLabel(detail.action)}</Badge>
              <span className="text-muted-foreground">
                {detail.affectedCount}{" "}
                {detail.affectedCount === 1 ? "registro" : "registros"}
              </span>
              {detail.reversed && (
                <Badge variant="outline">
                  <CheckCircle2 />
                  Já revertido
                </Badge>
              )}
            </div>
            {detail.summary && (
              <p className="text-sm text-muted-foreground wrap-anywhere">
                {detail.summary}
              </p>
            )}
            {reversible && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                <span className="flex-1 basis-56 text-sm">
                  Só é possível reverter registros sem alterações posteriores.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAnalyze(true)}
                >
                  <RotateCcw />
                  Analisar reversão
                </Button>
              </div>
            )}
            {detail.changes?.map((change) => (
              <ChangeCard
                key={change.id}
                change={change}
                deleted={detail.action === "scope.deleted"}
              />
            ))}
          </div>
        )}
        {analyze && reversible && (
          <Reversal
            eventId={event.id}
            close={() => setAnalyze(false)}
            onReverted={onReverted}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
function Reversal({
  eventId,
  close,
  onReverted,
}: {
  eventId: string;
  close: () => void;
  onReverted: (event: AuditEvent) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const {
    data: reversalPreview,
    error,
    isLoading,
  } = useSWR("audit:preview:" + eventId, () =>
    auditApi.previewReversal(eventId),
  );
  const ready =
    !saving &&
    !isLoading &&
    !error &&
    reversalPreview?.eventId === eventId &&
    reversalPreview.reversible &&
    reversalPreview.eligible > 0 &&
    confirmation === "REVERTER";
  async function confirmReversal() {
    if (!ready) return;
    setSaving(true);
    try {
      const { result, event } = await auditApi.reverseEvent(eventId);
      toast.success(
        result.reverted === 1
          ? "1 alteração revertida."
          : result.reverted + " alterações revertidas.",
      );
      onReverted(event);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Não foi possível reverter a operação.",
      );
      setSaving(false);
      close();
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) close();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className="max-h-[85vh] grid-cols-1 overflow-y-auto rounded-2xl p-4 sm:max-w-2xl sm:p-6"
      >
        <DialogHeader>
          <DialogTitle>Confirmar reversão</DialogTitle>
          <DialogDescription>
            Esta é uma nova operação auditada. O evento original não será
            alterado ou apagado.
          </DialogDescription>
        </DialogHeader>
        {error || (!isLoading && reversalPreview?.eventId !== eventId) ? (
          <p role="alert">
            Não foi possível verificar os conflitos. Feche e tente novamente.
          </p>
        ) : isLoading ? (
          <div className="flex items-center justify-center p-8 text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" /> Verificando
            conflitos...
          </div>
        ) : reversalPreview ? (
          <div className="min-w-0 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <StatusMetric
                label="Elegíveis"
                value={reversalPreview.eligible}
                tone="success"
              />
              <StatusMetric
                label="Conflitos"
                value={reversalPreview.conflicts}
                tone="warning"
              />
              <StatusMetric
                label="Outros ignorados"
                value={reversalPreview.skipped - reversalPreview.conflicts}
                tone="neutral"
              />
            </div>
            {reversalPreview.conflicts ? (
              <Alert>
                <AlertTriangle />
                <AlertTitle>Há alterações posteriores</AlertTitle>
                <AlertDescription>
                  Escopos com conflito serão preservados e ignorados pela
                  reversão.
                </AlertDescription>
              </Alert>
            ) : null}
            <div className="max-h-52 space-y-2 overflow-y-auto rounded-lg border p-2">
              {reversalPreview.items.map((item) => (
                <div
                  key={item.changeId}
                  className="flex items-start flex-wrap justify-between gap-3 rounded-md p-2 text-sm wrap-anywhere"
                >
                  <div>
                    <div className="font-medium">{item.label}</div>
                    {item.reason ? (
                      <div className="text-xs text-muted-foreground">
                        {item.reason}
                      </div>
                    ) : null}
                  </div>
                  <Badge
                    variant={item.status === "eligible" ? "default" : "outline"}
                  >
                    {item.status === "eligible" ? "Será revertido" : "Ignorado"}
                  </Badge>
                </div>
              ))}
            </div>
            <label className="space-y-2 text-sm font-medium">
              <span>
                Digite <strong>REVERTER</strong> para confirmar
              </span>
              <Input
                disabled={saving}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
              />
            </label>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={close}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={!ready}
            onClick={() => void confirmReversal()}
          >
            {saving ? <Loader2 className="animate-spin" /> : <RotateCcw />}{" "}
            Reverter elegíveis
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "success" | "warning" | "neutral";
}) {
  const colors =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100"
        : "bg-muted";
  return (
    <div
      className={`min-w-0 rounded-lg border p-1.5 text-center wrap-anywhere sm:p-3 ${colors}`}
    >
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs">{label}</div>
    </div>
  );
}
