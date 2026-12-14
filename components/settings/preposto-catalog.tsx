"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function apiError(error: unknown) {
  const candidate = error as {
    response?: {
      data?: { message?: string; errors?: Record<string, string[]> };
    };
    message?: string;
  };
  const errors = candidate.response?.data?.errors;
  return (
    (errors && Object.values(errors).flat()[0]) ||
    candidate.response?.data?.message ||
    candidate.message ||
    "Não foi possível concluir a operação."
  );
}

export function Status({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium",
        active
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "bg-muted text-muted-foreground",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

export type Removal = {
  action: "Excluir" | "Inativar" | "Desvincular";
  name: string;
  description: string;
  submit: () => Promise<void>;
};

export function ConfirmRemoval({
  request,
  onClose,
}: {
  request: Removal;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await request.submit();
      onClose();
    } catch (e) {
      setError(apiError(e));
      setSaving(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent className="rounded-2xl bg-card" showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle className="pr-5 leading-snug wrap-anywhere">
            {request.action} {request.name}?
          </DialogTitle>
          <DialogDescription>{request.description}</DialogDescription>
        </DialogHeader>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="destructive" disabled={saving} onClick={submit}>
            {saving ? "Aguarde…" : request.action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function money(
  value: number | null,
  currency: string,
  description: string | null,
) {
  if (value == null) return description || "Valor não informado";
  const amount = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: /^[a-z]{3}$/i.test(currency) ? currency : "BRL",
  }).format(Number(value));
  return [amount, description].filter(Boolean).join(" · ");
}
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  busy,
  onSubmit,
  wide = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!busy) onOpenChange(open);
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className={
          wide
            ? "max-h-[90dvh] grid-cols-1 overflow-y-auto rounded-2xl bg-card p-4 sm:p-6 sm:max-w-3xl"
            : "max-h-[90dvh] grid-cols-1 overflow-y-auto rounded-2xl bg-card p-4 sm:p-6 sm:max-w-xl"
        }
      >
        <DialogHeader className="pr-4 text-left">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="min-w-0 space-y-4">
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-4 rounded-xl bg-muted/55 p-4"
          >
            {children}
          </fieldset>
          <DialogFooter className="flex-row justify-end">
            <Button
              type="button"
              disabled={busy}
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid min-w-0 grid-cols-1 gap-2 text-sm font-medium [&_input]:h-10 [&_input]:rounded-lg [&_input]:bg-card [&_textarea]:bg-card [&_select]:bg-card">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Check({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 accent-primary"
      />{" "}
      {label}
    </label>
  );
}
export function text(form: FormData, name: string) {
  return String(form.get(name) || "").trim();
}
export function nullableText(form: FormData, name: string) {
  return text(form, name) || null;
}
