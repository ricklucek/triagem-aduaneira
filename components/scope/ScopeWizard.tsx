"use client";

import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { EtapaFormulario, EscopoForm } from "@/domain/scope/types";
import {
  validarEtapa,
  validarFormularioCompleto,
} from "@/domain/scope/validate";
import StepSobreEmpresa from "./StepSobreEmpresa";
import StepContatos from "./StepContatos";
import StepOperacao from "./StepOperacao";
import StepImportacao from "./StepImportacao";
import StepServicosImportacao from "./StepServicosImportacao";
import StepExportacao from "./StepExportacao";
import StepServicosExportacao from "./StepServicosExportacao";
import StepFinanceiro from "./StepFinanceiro";
import {
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StepPills,
  Toolbar,
} from "@/components/ui/form-layout";
import type { ScopeResponsible } from "@/lib/api/types/scope-metadata";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { toast } from "@/components/ui/toast";
import ExistingClientScopeDialog from "./ExistingClientScopeDialog";
import { clientsApi } from "@/lib/api/services/clients";
import type { ClientApi } from "@/lib/api/types/client-api";
import { AxiosError } from "@/lib/vendor/axios";
import { ScopeAttachmentStep } from "./ScopeAttachments";

type ScopeStep = EtapaFormulario | "ANEXOS";

function buildEtapas(data: EscopoForm): ScopeStep[] {
  const etapas: ScopeStep[] = ["SOBRE_EMPRESA", "CONTATOS", "OPERACAO"];

  if (data.operacao.tipos.includes("IMPORTACAO")) {
    etapas.push("IMPORTACAO", "SERVICOS_IMPORTACAO");
  }

  if (data.operacao.tipos.includes("EXPORTACAO")) {
    etapas.push("EXPORTACAO", "SERVICOS_EXPORTACAO");
  }

  etapas.push("FINANCEIRO", "ANEXOS");
  return etapas;
}

const STEP_ERROR_PREFIXES: Record<ScopeStep, string[]> = {
  SOBRE_EMPRESA: ["sobreEmpresa."],
  CONTATOS: ["contatos."],
  OPERACAO: ["operacao.tipos"],
  IMPORTACAO: ["operacao.importacao."],
  SERVICOS_IMPORTACAO: ["servicos.importacao."],
  EXPORTACAO: ["operacao.exportacao."],
  SERVICOS_EXPORTACAO: ["servicos.exportacao."],
  FINANCEIRO: ["financeiro."],
  ANEXOS: [],
};

const GLOBAL_ERROR_PREFIXES = [
  "sobreEmpresa.",
  "contatos.",
  "operacao.",
  "servicos.",
  "financeiro.",
];

function getStepForErrorPath(path: string, etapas: ScopeStep[]) {
  return (
    etapas.find((etapa) =>
      STEP_ERROR_PREFIXES[etapa].some(
        (prefix) => path === prefix || path.startsWith(prefix),
      ),
    ) ?? etapas[0]
  );
}

function getScopedErrorPath(path: string, etapa: ScopeStep) {
  for (const prefix of STEP_ERROR_PREFIXES[etapa]) {
    if (path === prefix || path.startsWith(prefix)) {
      return path.replace(prefix, "");
    }
  }

  return path;
}

function escapeSelectorValue(value: string) {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}

const STEP_LABELS: Record<ScopeStep, string> = {
  SOBRE_EMPRESA: "Sobre a Empresa",
  CONTATOS: "Contatos",
  OPERACAO: "Operação",
  IMPORTACAO: "Importação",
  SERVICOS_IMPORTACAO: "Serviços Importação",
  EXPORTACAO: "Exportação",
  SERVICOS_EXPORTACAO: "Serviços Exportação",
  FINANCEIRO: "Financeiro",
  ANEXOS: "Anexos (opcional)",
};

type Props = {
  form: EscopoForm;
  setForm: Dispatch<SetStateAction<EscopoForm>>;
  responsaveis?: ScopeResponsible[];
  onSave?: (data: EscopoForm) => Promise<void> | void;
  onPublish?: () => Promise<void> | void;
  title?: string;
  subtitle?: string;
  status?: string;
};

export default function ScopeWizard({
  form,
  setForm,
  responsaveis = [],
  onSave,
  onPublish,
  title = "Escopos",
}: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [attachmentsBusy, setAttachmentsBusy] = useState(false);
  const controlsBusy = saving || attachmentsBusy;
  const [savedMessage, setSavedMessage] = useState("Não salvo");
  const [errorSheetOpen, setErrorSheetOpen] = useState(false);
  const [existingScopeClient, setExistingScopeClient] =
    useState<ClientApi | null>(null);
  const [existingScopeDialogOpen, setExistingScopeDialogOpen] = useState(false);

  const router = useRouter();
  const { scopeId = "" } = useParams<{ scopeId?: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const etapas = useMemo(() => buildEtapas(form), [form]);

  const stepFromUrl = searchParams.get("step");
  const etapaAtual = etapas.includes(stepFromUrl as ScopeStep)
    ? (stepFromUrl as ScopeStep)
    : etapas[0];

  const etapaAtualIndex = etapas.indexOf(etapaAtual);
  const isLastStep = etapaAtualIndex === etapas.length - 1;
  const isFirstStep = etapaAtualIndex === 0;
  const fieldFromUrl = searchParams.get("field");

  const handleExistingScopeChange = useCallback((client: ClientApi | null) => {
    setExistingScopeClient(client);
    setExistingScopeDialogOpen(Boolean(client?.scope_id));
  }, []);

  const showConflictFromCnpj = useCallback(
    async (data: EscopoForm): Promise<boolean> => {
      const cnpj = data.sobreEmpresa.cnpj;
      if (cnpj.length !== 14) return false;

      try {
        const response = await clientsApi.listClients({
          cnpj,
          limit: 2,
          offset: 0,
        });
        const client =
          response.items.find(
            (item) => Boolean(item.scope_id) && item.scope_id !== scopeId,
          ) ?? null;

        if (!client) return false;

        handleExistingScopeChange(client);
        return true;
      } catch {
        return false;
      }
    },
    [handleExistingScopeChange, scopeId],
  );

  useEffect(() => {
    if (!fieldFromUrl) return;

    const scopedPath = getScopedErrorPath(fieldFromUrl, etapaAtual);
    const guess = scopedPath.split(".").at(-1) ?? scopedPath;
    const candidates = [fieldFromUrl, scopedPath, guess].filter(Boolean);

    const timeout = window.setTimeout(() => {
      const target =
        candidates
          .flatMap((candidate) => {
            const escaped = escapeSelectorValue(candidate);
            return [
              document.querySelector<HTMLElement>(`[name='${escaped}']`),
              document.querySelector<HTMLElement>(`#${escaped}`),
              document.querySelector<HTMLElement>(
                `[data-error-path='${escaped}']`,
              ),
            ];
          })
          .find(Boolean) ??
        Array.from(
          document.querySelectorAll<HTMLElement>("[aria-invalid='true']"),
        )[0];

      if (!target) return;

      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
    }, 150);

    return () => window.clearTimeout(timeout);
  }, [etapaAtual, fieldFromUrl]);

  const persist = useCallback(
    async (data: EscopoForm, silent = false): Promise<boolean> => {
      if (!onSave) return true;

      setSaving(true);
      try {
        await onSave(data);
        setSavedMessage(silent ? "Salvo automaticamente" : "Salvo");
        return true;
      } catch (error) {
        setSavedMessage("Erro ao salvar");
        if (error instanceof AxiosError && error.status === 409) {
          const conflictShown = await showConflictFromCnpj(data);
          if (!conflictShown) {
            toast.error("Este cliente já possui um escopo.");
          }
        } else {
          toast.error(
            error instanceof Error
              ? error.message
              : "Não foi possível salvar o escopo.",
          );
        }
        return false;
      } finally {
        setSaving(false);
      }
    },
    [onSave, showConflictFromCnpj],
  );

  const navigateToStep = useCallback(
    (nextStep: ScopeStep, method: "push" | "replace" = "push") => {
      if (attachmentsBusy) {
        toast.error("Aguarde o envio dos anexos antes de mudar de etapa.");
        return;
      }
      const q = new URLSearchParams(searchParams.toString());
      q.set("step", nextStep);

      const url = `${pathname}?${q.toString()}`;

      if (method === "replace") {
        router.replace(url);
        return;
      }

      router.push(url);
    },
    [pathname, router, searchParams, attachmentsBusy],
  );

  async function proximaEtapa() {
    const result = etapaAtual === "ANEXOS" ? { ok: true, errors: {} } : validarEtapa(etapaAtual, form);
    setErrors(result.errors);

    if (!result.ok) {
      setErrorSheetOpen(true);
      return;
    }

    const nextStep = etapas[etapaAtualIndex + 1];
    if (!nextStep) return;

    setErrors({});
    const saved = await persist(form, true);
    if (!saved) return;
    navigateToStep(nextStep, "push");
  }

  function etapaAnterior() {
    const previousStep = etapas[etapaAtualIndex - 1];
    if (!previousStep) return;

    setErrors({});
    navigateToStep(previousStep, "push");
  }

  async function finalizar() {
    const result = validarFormularioCompleto(form);
    setErrors(result.errors);

    if (!result.ok) {
      setErrorSheetOpen(true);
      return;
    }

    const ok = await persist(form, true);
    if (ok) {
      toast.success("Formulário válido. Rascunho salvo com sucesso.");
    }
  }

  async function publicar() {
    const result = validarFormularioCompleto(form);
    setErrors(result.errors);

    if (!result.ok) {
      setErrorSheetOpen(true);
      return;
    }

    const saved = await persist(form, true);
    if (!saved) return;

    if (onPublish) {
      try {
        await onPublish();
        setSavedMessage("Publicado");
        toast.success("Escopo publicado com sucesso.");
      } catch (error) {
        setSavedMessage("Erro ao publicar");
        if (error instanceof AxiosError && error.status === 409) {
          const conflictShown = await showConflictFromCnpj(form);
          if (!conflictShown) {
            toast.error("Este cliente já possui um escopo.");
          }
        } else {
          toast.error(
            error instanceof Error
              ? error.message
              : "Não foi possível publicar o escopo.",
          );
        }
        return;
      }
    }
    router.replace("/scope/list");
  }

  function focusErrorAt(path: string) {
    const targetStep = getStepForErrorPath(path, etapas);
    const q = new URLSearchParams(searchParams.toString());
    q.set("step", targetStep);
    q.set("field", path);

    setErrorSheetOpen(false);
    router.push(`${pathname}?${q.toString()}`);
  }

  const errorEntries = Object.entries(errors);
  const scopedErrors = useMemo(() => {
    const prefixes = STEP_ERROR_PREFIXES[etapaAtual];
    const map: Record<string, string> = {};
    const hasGlobalPrefix = (path: string) =>
      GLOBAL_ERROR_PREFIXES.some((prefix) => path.startsWith(prefix));

    for (const [path, message] of errorEntries) {
      let matched = false;
      for (const prefix of prefixes) {
        if (path === prefix || path.startsWith(prefix)) {
          map[path.replace(prefix, "")] = message;
          matched = true;
          break;
        }
      }

      if (!matched && !hasGlobalPrefix(path)) {
        map[path] = message;
      }
    }
    return map;
  }, [errorEntries, etapaAtual]);

  function renderEtapa() {
    switch (etapaAtual) {
      case "ANEXOS":
        return <ScopeAttachmentStep scopeId={scopeId} onBusyChange={setAttachmentsBusy} />;

      case "SOBRE_EMPRESA":
        return (
          <StepSobreEmpresa
            form={form}
            errors={scopedErrors}
            onChange={setForm}
            responsaveis={responsaveis}
            currentScopeId={scopeId}
            onExistingScopeChange={handleExistingScopeChange}
          />
        );

      case "CONTATOS":
        return (
          <StepContatos form={form} errors={errors} onChange={setForm} />
        );

      case "OPERACAO":
        return (
          <StepOperacao form={form} errors={scopedErrors} onChange={setForm} />
        );

      case "IMPORTACAO":
        return (
          <StepImportacao
            form={form}
            errors={scopedErrors}
            onChange={setForm}
            responsaveis={responsaveis}
          />
        );

      case "SERVICOS_IMPORTACAO":
        return (
          <StepServicosImportacao
            form={form}
            errors={scopedErrors}
            onChange={setForm}
          />
        );

      case "EXPORTACAO":
        return (
          <StepExportacao
            form={form}
            errors={scopedErrors}
            onChange={setForm}
            responsaveis={responsaveis}
          />
        );

      case "SERVICOS_EXPORTACAO":
        return (
          <StepServicosExportacao
            form={form}
            errors={scopedErrors}
            onChange={setForm}
            responsaveis={responsaveis}
          />
        );

      case "FINANCEIRO":
        return (
          <StepFinanceiro
            form={form}
            errors={scopedErrors}
            onChange={setForm}
          />
        );

      default:
        return null;
    }
  }

  return (
    <div className="pb-10">
      <PageHeader
        title={title}
        subtitle={`${saving ? "Salvando..." : savedMessage}`}
      />

      <StepPills
        steps={etapas.map((e) => STEP_LABELS[e])}
        currentIndex={etapaAtualIndex}
        onSelect={(index) => navigateToStep(etapas[index])}
      />

      <div style={{ marginBottom: 20 }}>{renderEtapa()}</div>

      <Sheet open={errorSheetOpen} onOpenChange={setErrorSheetOpen}>
        <SheetContent side="right" className="w-full max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Erros do formulário</SheetTitle>
            <SheetDescription>
              Revise os campos abaixo e use o botão para navegar até o ponto com
              erro.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 grid gap-3">
            {errorEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum erro encontrado no momento.
              </p>
            ) : (
              errorEntries.map(([path, message]) => (
                <div key={path} className="rounded-xl border p-4">
                  <p className="text-sm font-semibold">{path}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3"
                    onClick={() => focusErrorAt(path)}
                  >
                    Ir para o campo
                  </Button>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      <ExistingClientScopeDialog
        client={existingScopeClient}
        open={existingScopeDialogOpen}
        onOpenChange={setExistingScopeDialogOpen}
        onOpenScope={(existingScopeId) =>
          router.push(`/scope/view/${existingScopeId}`)
        }
      />

      <Toolbar
        left={
          !isFirstStep ? (
            <SecondaryButton
              type="button"
              onClick={etapaAnterior}
              disabled={controlsBusy}
            >
              Anterior
            </SecondaryButton>
          ) : (
            <div />
          )
        }
        right={
          <div style={{ display: "flex", gap: 8 }}>
            {isLastStep ? (
              <PrimaryButton type="button" onClick={publicar} disabled={controlsBusy}>
                Publicar
              </PrimaryButton>
            ) : (
              <>
                <SecondaryButton
                  type="button"
                  onClick={finalizar}
                  disabled={controlsBusy}
                >
                  Salvar rascunho
                </SecondaryButton>

                <PrimaryButton
                  type="button"
                  onClick={proximaEtapa}
                  disabled={controlsBusy}
                >
                  Próximo
                </PrimaryButton>
              </>
            )}
          </div>
        }
      />
    </div>
  );
}
