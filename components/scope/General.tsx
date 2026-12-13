"use client";

import { EscopoForm } from "@/domain/scope/types";

import { Card } from "@/components/ui/form-layout";
import { Field, TextArea } from "@/components/ui/form-fields";

type Props = {
  form: EscopoForm;
  onChange: (next: EscopoForm) => void;
};

export default function General({ form, onChange }: Props) {
  return (
    <Card className="gap-4 rounded-xl border-0 bg-zinc-100 p-4 shadow-none dark:bg-white/[0.06]">
      <Field
        label="Atividade principal"
        hint="Campo opcional. Descreva a atuação principal e outras características relevantes da empresa."
      >
        <TextArea
          className="min-h-28 bg-card"
          value={form.geral?.descricao ?? ""}
          onChange={(e) =>
            onChange({
              ...form,
              geral: {
                descricao: e.target.value,
              },
            })
          }
        />
      </Field>
    </Card>
  );
}
