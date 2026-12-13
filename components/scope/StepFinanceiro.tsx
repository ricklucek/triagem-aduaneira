"use client";

import { EscopoForm } from "@/domain/scope/types";
import ContaBancariaBlock from "./blocks/ContaBancariaBlock";
import {
  Field,
  Select,
  TextArea,
  TextInput,
} from "@/components/ui/form-fields";
import { Landmark, Plus, WalletCards } from "lucide-react";
import { PageAction } from "@/components/ui/page-actions";
import { FormSection } from "./FormSection";

type Props = {
  form: EscopoForm;
  errors: Record<string, string>;
  onChange: (next: EscopoForm) => void;
};

const BANCOS_SUGERIDOS = [
  "Banco do Brasil — 001",
  "Caixa Econômica Federal — 104",
  "Bradesco — 237",
  "Itaú Unibanco — 341",
  "Santander Brasil — 033",
  "Sicoob — 756",
  "Sicredi — 748",
];

export default function StepFinanceiro({ form, errors, onChange }: Props) {
  const financeiro = form.financeiro;
  const accounts = financeiro.dadosBancariosClienteDevolucaoSaldo ?? [];
  // Os registros antigos usam a grafia TRANSFERECIA.
  const preference =
    financeiro.preferencia === "TRANSFERECIA"
      ? "TRANSFERENCIA"
      : financeiro.preferencia;
  function patch(values: Partial<EscopoForm["financeiro"]>) {
    onChange({ ...form, financeiro: { ...financeiro, ...values } });
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <FormSection icon={WalletCards} title="Devolução de saldo">
        <Field label="Preferência de pagamento" error={errors.preferencia}>
          <Select
            name="preferencia"
            value={preference}
            onChange={(e) =>
              patch({
                preferencia: e.target
                  .value as EscopoForm["financeiro"]["preferencia"],
              })
            }
          >
            <option value="TRANSFERENCIA">Transferência</option>
            <option value="BOLETO">Boleto</option>
            <option value="PIX">PIX</option>
          </Select>
        </Field>
        {preference === "PIX" && (
          <Field
            label="Chave PIX para devolução de saldo"
            error={errors.chavePIXClienteDevolucaoSaldo}
          >
            <TextInput
              name="chavePIXClienteDevolucaoSaldo"
              value={financeiro.chavePIXClienteDevolucaoSaldo ?? ""}
              onChange={(e) =>
                patch({ chavePIXClienteDevolucaoSaldo: e.target.value })
              }
            />
          </Field>
        )}
      </FormSection>
      {preference === "TRANSFERENCIA" && (
        <FormSection
          title="Dados bancários do cliente"
          icon={Landmark}
          actions={
            <PageAction
              primary
              onClick={() =>
                patch({
                  dadosBancariosClienteDevolucaoSaldo: [
                    ...accounts,
                    { banco: "", agencia: "", conta: "" },
                  ],
                })
              }
            >
              <Plus /> Adicionar conta
            </PageAction>
          }
        >
          {accounts.map((account, index) => (
            <ContaBancariaBlock
              key={index}
              title={`Conta bancária ${index + 1}`}
              value={account}
              required={false}
              bancoOptions={BANCOS_SUGERIDOS}
              onChange={(value) =>
                patch({
                  dadosBancariosClienteDevolucaoSaldo: accounts.map(
                    (current, i) => (i === index ? value : current),
                  ),
                })
              }
            />
          ))}
        </FormSection>
      )}
      <Field
        label="Observações do financeiro"
        hint="Campo opcional"
        error={errors.observacoesFinanceiro}
      >
        <TextArea
          name="observacoesFinanceiro"
          value={financeiro.observacoesFinanceiro ?? ""}
          onChange={(e) => patch({ observacoesFinanceiro: e.target.value })}
        />
      </Field>
    </div>
  );
}
