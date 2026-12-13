"use client";

import { FormEvent, useState } from "react";
import { ArrowLeft, Pencil, Plus, Search, Tags } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { usersApi } from "@/lib/api/services/users";
import type {
  CreateUserTagPayload,
  UserTag,
  UserTagColor,
} from "@/lib/api/types/dashboard-api";
import { normalize } from "@/components/scope/directory/model";
import { UserTagBadge } from "./user-tag-badge";
import { StatusConfirmation } from "./status-confirmation";

const colors: { value: UserTagColor; label: string; swatch: string }[] = [
  { value: "slate", label: "Cinza", swatch: "bg-slate-500" },
  { value: "blue", label: "Azul", swatch: "bg-blue-500" },
  { value: "emerald", label: "Verde", swatch: "bg-emerald-500" },
  { value: "amber", label: "Âmbar", swatch: "bg-amber-500" },
  { value: "violet", label: "Violeta", swatch: "bg-violet-500" },
  { value: "rose", label: "Rosa", swatch: "bg-rose-500" },
];

export function UserTagManagerSheet({
  tags,
  onClose,
  onSaved,
}: {
  tags: UserTag[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<
    (CreateUserTagPayload & { id?: string }) | null
  >(null);
  const [status, setStatus] = useState<UserTag | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const query = normalize(search.trim());
  const visible = tags
    .filter((t) => normalize([t.name, t.description].join(" ")).includes(query))
    .sort(
      (a, b) =>
        Number(b.is_master) - Number(a.is_master) ||
        Number(b.active) - Number(a.active) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || saving) return;
    const { id, ...payload } = draft;
    setSaving(true);
    setError("");
    try {
      if (id) await usersApi.updateTag(id, payload);
      else await usersApi.createTag(payload);
      toast.success(id ? "Tag atualizada." : "Tag criada.");
      await onSaved();
      setDraft(null);
      setSearch("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível salvar a tag.",
      );
    } finally {
      setSaving(false);
    }
  }
  async function toggle(tag: UserTag) {
    await usersApi.updateTag(tag.id, { active: !tag.active });
    toast.success(tag.active ? "Tag inativada." : "Tag reativada.");
    await onSaved();
    setStatus(null);
  }
  const back = () => {
    setDraft(null);
    setError("");
  };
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
          <SheetTitle className="flex items-center gap-2">
            <Tags className="size-5 text-action" />
            {draft ? (draft.id ? "Editar tag" : "Nova tag") : "Gerenciar tags"}
          </SheetTitle>
          <SheetDescription>
            Organize as funções da equipe nos filtros e nas atribuições de
            escopos.
          </SheetDescription>
        </SheetHeader>
        {draft ? (
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={save}>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <fieldset
                disabled={saving}
                className="min-w-0 space-y-5 rounded-xl bg-muted/50 p-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="tag-name">Nome</Label>
                  <Input
                    className="bg-card"
                    id="tag-name"
                    maxLength={80}
                    required
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                  />
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">
                    Cor da tag
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <label
                        key={c.value}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm has-checked:border-action has-checked:bg-action/5 has-focus-visible:ring-2"
                      >
                        <input
                          name="color"
                          type="radio"
                          className="sr-only"
                          checked={draft.color === c.value}
                          onChange={() =>
                            setDraft({ ...draft, color: c.value })
                          }
                        />
                        <span className={"size-3 rounded-full " + c.swatch} />
                        {c.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="space-y-2">
                  <Label htmlFor="tag-description">Descrição</Label>
                  <Textarea
                    id="tag-description"
                    className="bg-card"
                    value={draft.description ?? ""}
                    placeholder="Quando esta tag deve ser usada?"
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                  />
                </div>
              </fieldset>
              {error && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
            <div className="flex justify-between gap-2 border-t p-4">
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={back}
              >
                <ArrowLeft />
                Voltar
              </Button>
              <Button type="submit" disabled={saving || !draft.name.trim()}>
                {saving
                  ? "Salvando…"
                  : draft.id
                    ? "Salvar alterações"
                    : "Criar tag"}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b p-4">
              <div className="relative min-w-36 flex-1">
                <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="search"
                  aria-label="Buscar tags"
                  placeholder="Buscar tags"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button
                onClick={() =>
                  setDraft({ name: "", description: "", color: "slate" })
                }
              >
                <Plus />
                Nova tag
              </Button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {!visible.length && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Nenhuma tag encontrada.
                </p>
              )}
              {visible.map((t) => (
                <section
                  key={t.id}
                  className="space-y-2 rounded-xl bg-muted/50 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <UserTagBadge
                      tag={t}
                      className="max-w-full whitespace-normal wrap-anywhere"
                    />
                    {t.is_system && <span>Padrão do sistema</span>}
                    {!t.active && (
                      <span className="text-destructive">Inativa</span>
                    )}
                  </div>
                  {t.description && (
                    <p className="text-sm wrap-anywhere text-muted-foreground">
                      {t.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-auto text-xs">
                      {t.users_count ?? 0}{" "}
                      {t.users_count === 1 ? "usuário" : "usuários"}
                    </span>
                    {!t.is_master && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={
                          (t.active ? "Inativar " : "Reativar ") + t.name
                        }
                        onClick={() => setStatus(t)}
                      >
                        {t.active ? "Inativar" : "Reativar"}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={"Editar " + t.name}
                      onClick={() =>
                        setDraft({
                          id: t.id,
                          name: t.name,
                          description: t.description ?? "",
                          color: t.color,
                        })
                      }
                    >
                      <Pencil />
                      Editar
                    </Button>
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
        {status && (
          <StatusConfirmation
            name={status.name}
            kind="tag"
            active={status.active}
            onClose={() => setStatus(null)}
            onConfirm={() => toggle(status)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
