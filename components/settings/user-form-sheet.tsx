"use client";
import { FormEvent, ReactNode, useState } from "react";
import { Contact, Info, ShieldCheck, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { usersApi } from "@/lib/api/services/users";
import type {
  CreateUserPayload,
  UserSummary,
  UserTag,
} from "@/lib/api/types/dashboard-api";
import { StatusConfirmation } from "./status-confirmation";

export const roleLabels: Record<UserSummary["role"], string> = {
  admin: "Administrador",
  comercial: "Comercial",
  credenciamento: "Credenciamento",
  operacao: "Operação",
};
const selectClass = "h-10 w-full rounded-lg border bg-card px-3 text-sm";

export function UserFormSheet({
  user,
  current,
  tags,
  onClose,
  onSaved,
}: {
  user?: UserSummary;
  current: string;
  tags: UserTag[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<CreateUserPayload>(() => ({
    nome: user?.nome ?? "",
    email: user?.email ?? "",
    password: "",
    role: user?.role ?? "operacao",
    setor: user?.setor ?? "",
    ativo: user?.ativo ?? true,
    tag_ids: user?.tags.map((t) => t.id) ?? [],
  }));
  const [submitting, setSubmitting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const master = tags.find((t) => t.is_master && t.active);
  const admin = form.role === "admin";
  const visible = tags.filter(
    (t) => t.active || user?.tags.some((assigned) => assigned.id === t.id),
  );
  const sameProfile =
    user &&
    form.role === user.role &&
    form.tag_ids.length === user.tags.length &&
    user.tags.every((t) => form.tag_ids.includes(t.id));
  const invalidTags =
    !sameProfile &&
    form.tag_ids.some((id) => !tags.some((t) => t.id === id && t.active));

  function setRole(role: UserSummary["role"]) {
    setForm({
      ...form,
      role,
      tag_ids:
        role === "admin"
          ? master
            ? [master.id]
            : []
          : form.tag_ids.filter((id) => id !== master?.id),
    });
  }
  function toggle(tag: UserTag, checked: boolean) {
    if (tag.is_master) {
      setRole(checked ? "admin" : "operacao");
      return;
    }
    setForm({
      ...form,
      tag_ids: checked
        ? [...form.tag_ids, tag.id]
        : form.tag_ids.filter((id) => id !== tag.id),
    });
  }

  async function save() {
    setSubmitting(true);
    setError("");
    try {
      if (user) {
        const { password, tag_ids, role, ...account } = form;
        // A API recusa tags inativas. Não reenviar o perfil ao editar apenas os dados pessoais.
        await usersApi.updateUser(user.id, {
          ...account,
          ...(password ? { password } : {}),
          ...(!sameProfile ? { tag_ids, role } : {}),
        });
      } else await usersApi.createUser(form);
      toast.success(user ? "Usuário atualizado." : "Usuário criado.");
      onClose();
      await onSaved();
    } catch (e) {
      setConfirm(false);
      setError(
        e instanceof Error ? e.message : "Não foi possível salvar o usuário.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting || invalidTags) return;
    if (admin && !master) {
      setError("A tag mestre Admin não está disponível.");
      return;
    }
    if (user && user.ativo !== form.ativo) {
      setConfirm(true);
      return;
    }
    void save();
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
    >
      <SheetContent
        showCloseButton={!submitting}
        className="w-full gap-0 bg-card sm:max-w-2xl"
      >
        <SheetHeader className="border-b p-5 pr-10">
          <SheetTitle>{user ? "Editar usuário" : "Novo usuário"}</SheetTitle>
          <SheetDescription>
            {user
              ? "Atualize os dados e as funções da pessoa na equipe."
              : "Cadastre uma pessoa e defina suas funções na equipe."}
          </SheetDescription>
        </SheetHeader>
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            <fieldset disabled={submitting} className="min-w-0 space-y-4">
              <section className="grid gap-4 rounded-xl bg-muted/55 p-4 sm:grid-cols-2">
                <h3 className="flex items-center gap-2 font-semibold sm:col-span-2">
                  <Contact className="size-4 text-action" />
                  Dados do usuário
                </h3>
                <Field id="user-name" label="Nome">
                  <Input
                    id="user-name"
                    value={form.nome}
                    autoComplete="off"
                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                    required
                  />
                </Field>
                <Field id="user-email" label="E-mail">
                  <Input
                    id="user-email"
                    type="email"
                    value={form.email}
                    autoComplete="off"
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </Field>
                <Field id="user-sector" label="Setor">
                  <Input
                    id="user-sector"
                    value={form.setor}
                    onChange={(e) =>
                      setForm({ ...form, setor: e.target.value })
                    }
                    placeholder="Ex.: Operações"
                    required
                  />
                </Field>
                <Field
                  id="user-password"
                  label={user ? "Nova senha (opcional)" : "Senha"}
                >
                  <Input
                    id="user-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    minLength={8}
                    required={!user}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Mínimo de 8 caracteres"
                  />
                </Field>
              </section>
              <section className="grid gap-4 rounded-xl bg-muted/55 p-4 sm:grid-cols-2">
                <h3 className="flex items-center gap-2 font-semibold sm:col-span-2">
                  <ShieldCheck className="size-4 text-action" />
                  Acesso à plataforma
                </h3>
                <Field id="user-role" label="Perfil de acesso">
                  <select
                    id="user-role"
                    className={selectClass}
                    value={form.role}
                    onChange={(e) =>
                      setRole(e.target.value as UserSummary["role"])
                    }
                  >
                    {Object.entries(roleLabels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="user-status" label="Status">
                  <select
                    id="user-status"
                    className={selectClass}
                    value={form.ativo ? "active" : "inactive"}
                    disabled={user?.id === current}
                    onChange={(e) =>
                      setForm({ ...form, ativo: e.target.value === "active" })
                    }
                  >
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                  </select>
                </Field>
              </section>
              <section className="space-y-3 rounded-xl bg-muted/55 p-4">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Tags className="size-4 text-action" />
                  Tags do perfil
                </h3>
                <p className="flex gap-2 text-sm text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" />
                  {admin
                    ? "A tag Admin é exclusiva. Selecione outro perfil para atribuir funções operacionais."
                    : "As tags definem quem aparece nas atribuições de escopos. A tag Admin substitui as demais e concede acesso administrativo."}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {visible.map((tag) => {
                    const checked = form.tag_ids.includes(tag.id);
                    return (
                      <label
                        key={tag.id}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 text-sm has-checked:border-action has-checked:bg-action/5 has-disabled:cursor-not-allowed has-disabled:opacity-60"
                      >
                        <input
                          type="checkbox"
                          aria-label={tag.name}
                          checked={checked}
                          disabled={
                            (admin && !tag.is_master) ||
                            (!tag.active && !checked)
                          }
                          onChange={(e) => toggle(tag, e.target.checked)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0 wrap-anywhere">
                          <strong className="font-medium">
                            {tag.name}
                            {tag.active ? "" : " (inativa)"}
                          </strong>
                          {tag.is_system && tag.code === "comercial" && tag.active && (
                            <span className="mt-1 block text-xs font-medium">
                              Permite editar e publicar todos os escopos publicados
                              da empresa e os próprios rascunhos, sem mudar o perfil.
                            </span>
                          )}
                          {tag.description && (
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {tag.description}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            </fieldset>
          </div>
          <div className="border-t p-4">
            {(error || invalidTags) && (
              <p role="alert" className="mb-3 text-sm text-destructive">
                {invalidTags
                  ? "Desmarque as tags inativas antes de substituir as funções."
                  : error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting || invalidTags}>
                {submitting ? "Salvando…" : "Salvar usuário"}
              </Button>
            </div>
          </div>
        </form>
        {confirm && user && (
          <StatusConfirmation
            name={user.nome}
            kind="usuário"
            active={user.ativo}
            onClose={() => setConfirm(false)}
            onConfirm={save}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
function Field({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2 [&_input]:h-10 [&_input]:rounded-lg [&_input]:bg-card">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
