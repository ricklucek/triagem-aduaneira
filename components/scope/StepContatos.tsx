"use client";

import { EscopoForm } from "@/domain/scope/types";
import { Field, TextInput } from "@/components/ui/form-fields";
import { Plus, Trash2, UserRound } from "lucide-react";
import { Grid } from "@/components/ui/form-layout";
import { PageAction, PageActions } from "@/components/ui/page-actions";
import { FormSection } from "./FormSection";

type Props = {
  form: EscopoForm;
  errors: Record<string, string>;
  onChange: (next: EscopoForm) => void;
};

export default function StepContatos({ form, errors, onChange }: Props) {
  function updateContato(
    index: number,
    patch: Partial<(typeof form.contatos)[number]>,
  ) {
    const next = [...form.contatos];
    next[index] = { ...next[index], ...patch };
    onChange({ ...form, contatos: next });
  }

  function addContato() {
    onChange({
      ...form,
      contatos: [
        ...form.contatos,
        { nome: "", cargoDepartamento: "", email: "", telefone: "" },
      ],
    });
  }

  function removeContato(index: number) {
    onChange({
      ...form,
      contatos: form.contatos.filter((_, i) => i !== index),
    });
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Todos os campos são opcionais.
        </p>
        <PageActions label="Ações de contatos">
          <PageAction primary onClick={addContato}>
            <Plus /> Adicionar contato
          </PageAction>
        </PageActions>
      </div>
      {form.contatos.map((contato, index) => (
        <FormSection
          key={index}
          icon={UserRound}
          title={`Contato ${index + 1}`}
          actions={
            <PageAction
              onClick={() => removeContato(index)}
              aria-label={`Remover contato ${index + 1}`}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 /> Remover
            </PageAction>
          }
        >
          <Grid columns={2}>
            <Field label="Nome" error={errors[`contatos.${index}.nome`]}>
              <TextInput
                name={`contatos.${index}.nome`}
                invalid={Boolean(errors[`contatos.${index}.nome`])}
                value={contato.nome}
                onChange={(e) => updateContato(index, { nome: e.target.value })}
              />
            </Field>

            <Field
              label="Cargo/Departamento"
              error={errors[`contatos.${index}.cargoDepartamento`]}
            >
              <TextInput
                name={`contatos.${index}.cargoDepartamento`}
                invalid={Boolean(errors[`contatos.${index}.cargoDepartamento`])}
                value={contato.cargoDepartamento}
                onChange={(e) =>
                  updateContato(index, { cargoDepartamento: e.target.value })
                }
              />
            </Field>

            <Field
              label="E-mail"

              error={errors[`contatos.${index}.email`]}
            >
              <TextInput
                type="email"
                name={`contatos.${index}.email`}
                invalid={Boolean(errors[`contatos.${index}.email`])}
                value={contato.email}
                onChange={(e) =>
                  updateContato(index, { email: e.target.value })
                }
              />
            </Field>

            <Field
              label="Telefone"
              error={errors[`contatos.${index}.telefone`]}
            >
              <TextInput
                name={`contatos.${index}.telefone`}
                invalid={Boolean(errors[`contatos.${index}.telefone`])}
                value={contato.telefone}
                onChange={(e) =>
                  updateContato(index, { telefone: e.target.value })
                }
              />
            </Field>
          </Grid>
        </FormSection>
      ))}

      {form.contatos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum contato adicionado.
        </p>
      ) : null}

      {errors["contatos"] ? (
        <div className="text-sm font-medium text-destructive">
          {errors["contatos"]}
        </div>
      ) : null}
    </div>
  );
}
