"use client";

import { useState, type FormEvent } from "react";
import { Banknote, Landmark, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { organizationSettingsApi } from "@/lib/api/services/organization-settings";
import type { AdminSettingsResponse } from "@/lib/api/types/scope-metadata";

const fields = [
  ["banco", "Banco"],
  ["nome_banco", "Nome do banco"],
  ["agencia", "Agência"],
  ["conta", "Conta"],
] as const;

function parseSalary(text: string) {
  const value = text.trim();
  if (/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(value))
    return Number(value.replaceAll(".", "").replace(",", "."));
  if (/^\d+\.\d{1,2}$/.test(value)) return Number(value);
  return NaN;
}

export function AdminFixedInfoSheet({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminSettingsResponse;
  onClose: () => void;
  onSaved: (result: AdminSettingsResponse) => void;
}) {
  const [salary, setSalary] = useState(() =>
    Number(initial.salarioMinimoVigente)
      ? Number(initial.salarioMinimoVigente).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "",
  );
  const [bank, setBank] = useState(initial.dadosBancariosCasco);
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setFailed(false);
    const unset = !salary.trim() && !Number(initial.salarioMinimoVigente);
    const amount = unset ? 0 : parseSalary(salary);
    if (
      !Number.isFinite(amount) ||
      amount > Number.MAX_SAFE_INTEGER / 100 ||
      (!unset && amount <= 0)
    ) {
      setInvalid(true);
      e.currentTarget.querySelector<HTMLInputElement>("#salary")?.focus();
      return;
    }
    setSaving(true);
    try {
      const updated = await organizationSettingsApi.updateSettings({
        salarioMinimoVigente: amount,
        dadosBancariosCasco: {
          banco: bank.banco.trim(),
          nome_banco: bank.nome_banco?.trim() ?? "",
          agencia: bank.agencia.trim(),
          conta: bank.conta.trim(),
        },
      });
      onSaved(updated);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <SheetContent
        className="w-full gap-0 bg-card sm:max-w-xl"
        showCloseButton={!saving}
      >
        <SheetHeader className="border-b p-5 pr-10">
          <SheetTitle>Editar informações fixas</SheetTitle>
          <SheetDescription>
            Os escopos da organização usam estes valores.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <fieldset
            disabled={saving}
            className="min-w-0 flex-1 space-y-5 overflow-y-auto p-5"
          >
            <div className="space-y-3 rounded-xl bg-muted/60 p-4">
              <Label htmlFor="salary">
                <Banknote className="size-4 text-action" />
                Salário mínimo vigente (R$)
              </Label>
              <Input
                id="salary"
                className="bg-card"
                inputMode="decimal"
                placeholder="0,00"
                value={salary}
                aria-invalid={invalid}
                aria-describedby={invalid ? "salary-error" : undefined}
                onChange={(e) => {
                  setSalary(e.target.value);
                  setInvalid(false);
                }}
              />
              {invalid && (
                <p
                  role="alert"
                  id="salary-error"
                  className="text-sm text-destructive"
                >
                  Informe um valor positivo, por exemplo 1.234,56.
                </p>
              )}
            </div>
            <section className="space-y-4 rounded-xl bg-muted/60 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Landmark className="size-4 text-action" />
                Dados bancários da CASCO
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(([key, label]) => (
                  <div key={key} className="grid gap-2">
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      className="bg-card"
                      autoComplete="off"
                      value={bank[key] ?? ""}
                      onChange={(e) =>
                        setBank({ ...bank, [key]: e.target.value })
                      }
                    />
                  </div>
                ))}
              </div>
            </section>
          </fieldset>
          {failed && (
            <p className="px-5 pb-3 text-sm text-destructive" role="alert">
              Não foi possível salvar. Confira os dados e tente novamente.
            </p>
          )}
          <SheetFooter className="flex-row justify-end border-t">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              <Save />
              {saving ? "Salvando…" : "Salvar alterações"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
