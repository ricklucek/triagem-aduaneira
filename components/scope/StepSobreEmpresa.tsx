"use client";

import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import { Building2, MapPin, ReceiptText } from "lucide-react";
import { FormSection } from "./FormSection";
import { EscopoForm } from "@/domain/scope/types";
import {
  Field,
  Select,
  TextArea,
  TextInput,
} from "@/components/ui/form-fields";
import { Grid } from "@/components/ui/form-layout";
import { ResponsiblePicker } from "@/components/scope/ResponsiblePicker";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";
import type { ClientApi } from "@/lib/api/types/client-api";
import { formatCNPJ } from "@/utils/format";
import { clientsApi } from "@/lib/api/services/clients";
import { publicApi } from "@/lib/api/services/public";
import { formatCnae, parseCnae, parseCnaeLines } from "@/domain/scope/cnae";

type Props = {
  form: EscopoForm;
  errors: Record<string, string>;
  onChange: Dispatch<SetStateAction<EscopoForm>>;
  responsaveis: ScopeResponsible[];
  currentScopeId?: string;
  onExistingScopeChange?: (client: ClientApi | null) => void;
};

export default function StepSobreEmpresa({
  form,
  errors,
  onChange,
  responsaveis,
  currentScopeId,
  onExistingScopeChange,
}: Props) {
  const s = form.sobreEmpresa;
  const principal = parseCnae(s.cnaePrincipal ?? "");
  const secondary = parseCnaeLines(s.cnaeSecundario);
  const [loadingCnpj, setLoadingCnpj] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [checkingScope, setCheckingScope] = useState(false);
  const [scopeLookupError, setScopeLookupError] = useState<string | null>(null);
  const [existingScopeId, setExistingScopeId] = useState<string | null>(null);
  const lookupStart = useRef<typeof s | null>(null);

  function patch(patchData: Partial<typeof s>) {
    onChange((current) => ({
      ...current,
      sobreEmpresa: { ...current.sobreEmpresa, ...patchData },
    }));
  }

  useEffect(() => {
    // Voltar à etapa não deve sobrescrever dados que já foram conferidos.
    const start = lookupStart.current;
    if (!start || start.cnpj !== s.cnpj) return;
    let cancelled = false;
    async function lookup(initial: typeof s) {
      try {
        const data = await publicApi.lookupCompanyByCnpj(initial.cnpj);
        if (cancelled) return;
        const changes: Partial<typeof s> = {
          razaoSocial: data.razao_social,
          inscricaoEstadual: data.inscricaoEstadual,
          inscricaoMunicipal: data.inscricaoMunicipal,
          enderecoCompletoEscritorio: `${data.logradouro}, ${data.bairro}, n°${data.numero} - ${data.municipio}/${data.uf} - CEP: ${data.cep}`,
          cnaePrincipal:
            data.cnae_fiscal && data.cnae_fiscal_descricao
              ? formatCnae(data.cnae_fiscal, data.cnae_fiscal_descricao)
              : undefined,
          cnaeSecundario: data.cnaes_secundarios
            ?.map((c) => formatCnae(c.codigo, c.descricao))
            .join("\n"),
          regimeTributacao: data.regimeTributacao ?? undefined,
        };
        onChange((current) => {
          if (current.sobreEmpresa.cnpj !== initial.cnpj) return current;
          const untouched = Object.entries(changes).filter(
            ([key, value]) =>
              value != null &&
              initial[key as keyof typeof s] ===
                current.sobreEmpresa[key as keyof typeof s],
          );
          return {
            ...current,
            sobreEmpresa: {
              ...current.sobreEmpresa,
              ...Object.fromEntries(untouched),
            },
          };
        });
      } catch {
        if (!cancelled)
          setLookupError(
            "Não foi possível consultar os dados públicos do CNPJ agora.",
          );
      } finally {
        if (!cancelled) setLoadingCnpj(false);
      }
    }
    void lookup(start);
    return () => {
      cancelled = true;
    };
  }, [onChange, s.cnpj]);

  useEffect(() => {
    if (!onExistingScopeChange) return;
    const notifyExistingScopeChange = onExistingScopeChange;

    if (s.cnpj.length !== 14) return;

    let cancelled = false;

    async function checkExistingScope() {
      setCheckingScope(true);
      setScopeLookupError(null);

      try {
        const response = await clientsApi.listClients({
          cnpj: s.cnpj,
          limit: 2,
          offset: 0,
        });

        if (cancelled) return;

        const clientWithAnotherScope =
          response.items.find(
            (client) =>
              Boolean(client.scope_id) && client.scope_id !== currentScopeId,
          ) ?? null;

        setExistingScopeId(clientWithAnotherScope?.scope_id ?? null);
        notifyExistingScopeChange(clientWithAnotherScope);
      } catch {
        if (cancelled) return;
        setScopeLookupError(
          "Não foi possível verificar se este CNPJ já possui escopo.",
        );
      } finally {
        if (!cancelled) setCheckingScope(false);
      }
    }

    void checkExistingScope();

    return () => {
      cancelled = true;
    };
  }, [currentScopeId, onExistingScopeChange, s.cnpj]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <FormSection title="Dados cadastrais" icon={Building2}>
        <Grid>
          <Field
            label="CNPJ"
            required
            error={
              errors["cnpj"] ??
              (existingScopeId
                ? "Este CNPJ já está vinculado a outro escopo."
                : undefined)
            }
            hint={
              checkingScope
                ? "Verificando se o cliente já possui escopo..."
                : scopeLookupError
                  ? scopeLookupError
                  : loadingCnpj
                    ? "Consultando Receita Federal..."
                    : (lookupError ??
                      (s.cnpj.length < 14
                        ? "Digite os 14 dígitos para buscar os dados da empresa."
                        : undefined))
            }
          >
            <TextInput
              invalid={Boolean(errors["cnpj"] || existingScopeId)}
              name="cnpj"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              value={formatCNPJ(s.cnpj)}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "").slice(0, 14);
                if (raw !== s.cnpj) {
                  lookupStart.current =
                    raw.length === 14 ? { ...s, cnpj: raw } : null;
                  setLoadingCnpj(raw.length === 14);
                  setLookupError(null);
                  setCheckingScope(false);
                  setScopeLookupError(null);
                  setExistingScopeId(null);
                  onExistingScopeChange?.(null);
                  patch({ cnpj: raw });
                }
              }}
            />
          </Field>
          <div data-error-path="responsavelComercial">
            <ResponsiblePicker
              label="Responsável comercial"
              required
              value={s.responsavelComercial}
              onChange={(value) => patch({ responsavelComercial: value })}
              options={responsaveis}
              filterRoles={["comercial", "admin"]}
              error={errors["responsavelComercial"]}
            />
          </div>
          <Field label="Razão Social" required error={errors["razaoSocial"]}>
            <TextInput
              invalid={Boolean(errors["razaoSocial"])}
              name="razaoSocial"
              value={s.razaoSocial}
              onChange={(e) => patch({ razaoSocial: e.target.value })}
            />
          </Field>
          <Field label="Nome Resumido" hint="Campo opcional">
            <TextInput
              name="nomeResumido"
              value={s.nomeResumido ?? ""}
              onChange={(e) => patch({ nomeResumido: e.target.value })}
            />
          </Field>
          <Field label="Inscrição Estadual" error={errors["inscricaoEstadual"]}>
            <TextInput
              invalid={Boolean(errors["inscricaoEstadual"])}
              name="inscricaoEstadual"
              value={s.inscricaoEstadual ?? ""}
              onChange={(e) => patch({ inscricaoEstadual: e.target.value })}
            />
          </Field>
          <Field label="Inscrição Municipal" hint="Campo opcional">
            <TextInput
              name="inscricaoMunicipal"
              value={s.inscricaoMunicipal ?? ""}
              onChange={(e) => patch({ inscricaoMunicipal: e.target.value })}
            />
          </Field>
        </Grid>
      </FormSection>
      <FormSection title="Endereços" icon={MapPin}>
        <Grid>
          <Field
            label="Endereço completo — escritório"
            required
            error={errors["enderecoCompletoEscritorio"]}
          >
            <TextInput
              invalid={Boolean(errors["enderecoCompletoEscritorio"])}
              name="enderecoCompletoEscritorio"
              value={s.enderecoCompletoEscritorio}
              onChange={(e) =>
                patch({ enderecoCompletoEscritorio: e.target.value })
              }
            />
          </Field>
          <Field label="Endereço completo — armazém" hint="Campo opcional">
            <TextInput
              name="enderecoCompletoArmazem"
              value={s.enderecoCompletoArmazem ?? ""}
              onChange={(e) =>
                patch({ enderecoCompletoArmazem: e.target.value })
              }
            />
          </Field>
        </Grid>
      </FormSection>
      <FormSection title="Atividade e tributação" icon={ReceiptText}>
        <Grid>
          <Field
            label="Regime de tributação"
            required
            error={errors["regimeTributacao"]}
          >
            <Select
              invalid={Boolean(errors["regimeTributacao"])}
              name="regimeTributacao"
              value={s.regimeTributacao}
              onChange={(e) =>
                patch({
                  regimeTributacao: e.target.value as typeof s.regimeTributacao,
                })
              }
            >
              <option value="">Selecione</option>
              <option value="SIMPLES_NACIONAL">Simples Nacional</option>
              <option value="LUCRO_PRESUMIDO">Lucro Presumido</option>
              <option value="LUCRO_REAL">Lucro Real</option>
              <option value="LUCRO_PRESUMIDO_OU_REAL">
                Lucro Presumido ou Real
              </option>
            </Select>
          </Field>
          <Field
            label="Modalidade Radar"
            required
            error={errors["modalidadeRadar"]}
          >
            <Select
              name="modalidadeRadar"
              invalid={Boolean(errors["modalidadeRadar"])}
              value={s.modalidadeRadar ?? ""}
              onChange={(e) =>
                patch({
                  modalidadeRadar: e.target.value as typeof s.modalidadeRadar,
                })
              }
            >
              <option value="">Selecione</option>
              <option value="RADAR_INATIVO">RADAR inativo</option>
              <option value="RADAR_LIMITADO_50K">
                RADAR Limitado U$50.000,00 CIF
              </option>
              <option value="RADAR_LIMITADO_150K">
                RADAR Limitado U$150.000,00 CIF
              </option>
              <option value="RADAR_ILIMITADO">RADAR ILIMITADO</option>
            </Select>
          </Field>
          <Field
            label="CNAE principal"
            required
            hint={principal.missingCode
              ? "Sem código. A descrição será salva como informada."
              : "Ex.: 46.23-1-09 - Comércio atacadista. A máscara é automática."}
            error={errors.cnaePrincipal ? principal.error : undefined}
          >
            <TextInput
              invalid={Boolean(errors.cnaePrincipal && principal.error)}
              name="cnaePrincipal"
              value={s.cnaePrincipal ?? ""}
              onBlur={() => {
                if (!principal.error && principal.value !== s.cnaePrincipal) {
                  patch({ cnaePrincipal: principal.value });
                }
              }}
              onChange={(e) => patch({ cnaePrincipal: e.target.value })}
            />
          </Field>
          <Field
            label="CNAEs secundários"
            hint={secondary.missingCode
              ? "Há atividades sem código. As descrições serão mantidas. Use uma por linha."
              : "Opcional. Uma atividade por linha, com ou sem código."}
            error={errors.cnaeSecundario ? secondary.error : undefined}
          >
            <TextArea
              invalid={Boolean(errors.cnaeSecundario && secondary.error)}
              name="cnaeSecundario"
              value={s.cnaeSecundario ?? ""}
              onBlur={() => {
                if (!secondary.error && secondary.value !== (s.cnaeSecundario ?? "")) {
                  patch({ cnaeSecundario: secondary.value });
                }
              }}
              onChange={(e) => patch({ cnaeSecundario: e.target.value })}
              className="min-h-32"
            />
          </Field>
        </Grid>
      </FormSection>
    </div>
  );
}
