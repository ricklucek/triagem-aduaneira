"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function StatusConfirmation({
  active,
  name,
  kind,
  onClose,
  onConfirm,
}: {
  active: boolean;
  name: string;
  kind: "usuário" | "tag";
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const action = active ? "Inativar" : "Reativar";
  async function confirm() {
    if (saving) return;
    setError("");
    setSaving(true);
    try {
      await onConfirm();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível alterar o status.",
      );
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
          <DialogTitle>
            {action} {kind}?
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">
            <strong className="text-foreground">{name}</strong>{" "}
            {kind === "usuário"
              ? active
                ? "perderá o acesso à plataforma. Os escopos vinculados não serão transferidos."
                : "voltará a ter acesso à plataforma com o perfil cadastrado."
              : active
                ? "ficará indisponível para novas atribuições. Os vínculos atuais serão mantidos."
                : "voltará a ficar disponível para atribuições."}
          </DialogDescription>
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
          <Button onClick={confirm} disabled={saving}>
            {saving ? "Salvando…" : action + " " + kind}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
