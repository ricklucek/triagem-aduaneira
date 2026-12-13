"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { UserRole } from "@/lib/api/types/auth-api";
import { available, defaults, panelLabels, type Panel } from "./preferences";

export default function PanelSettings({
  role,
  selected,
  onSave,
}: {
  role: UserRole;
  selected: Panel[];
  onSave: (selection: Panel[]) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(selected);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(selected);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-card">
          <SlidersHorizontal /> Personalizar painel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-auto bg-card">
        <DialogHeader>
          <DialogTitle>Personalizar painel</DialogTitle>
          <DialogDescription>
            Escolha o que mostrar na visão geral. A seleção vale para sua conta
            neste navegador.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="divide-y">
          <legend className="sr-only">Indicadores e seções do painel</legend>
          {available[role].map((id) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-3 py-2.5 text-sm"
            >
              <input
                className="size-4 shrink-0 accent-casco-red"
                type="checkbox"
                checked={draft.includes(id)}
                onChange={(event) =>
                  setDraft(
                    event.target.checked
                      ? [...draft, id]
                      : draft.filter((key) => id !== key),
                  )
                }
              />
              {panelLabels[id]}
            </label>
          ))}
        </fieldset>
        {!draft.length && (
          <p role="alert" className="text-sm">
            Selecione pelo menos um indicador ou seção.
          </p>
        )}
        <DialogFooter>
          <Button
            className="sm:mr-auto"
            variant="ghost"
            onClick={() => setDraft(defaults[role])}
          >
            Restaurar padrão
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            disabled={!draft.length}
            className="bg-casco-red text-white hover:bg-casco-red/90"
            onClick={() => {
              if (onSave(draft)) setOpen(false);
            }}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
