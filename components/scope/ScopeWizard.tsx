"use client";

import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { EscopoForm } from "@/domain/scope/types";
import {
  validarEtapa,
  validarFormularioCompleto,
} from "@/domain/scope/validate";
import { normalizeScopeCnaes } from "@/domain/scope/cnae";
import StepSobreEmpresa from "./StepSobreEmpresa";
import StepContatos from "./StepContatos";
import StepOperacao from "./StepOperacao";
import StepImportacao from "./StepImportacao";
import StepServicosImportacao from "./StepServicosImportacao";
import StepExportacao from "./StepExportacao";
import StepServicosExportacao from "./StepServicosExportacao";
import StepFinanceiro from "./StepFinanceiro";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  FilePenLine,
  Loader2,
  Save,
  Send,
} from "lucide-react";
import {
  ActionDivider,
  PageAction,
  PageActions,
} from "@/components/ui/page-actions";
import { cn } from "@/lib/utils";
import { formatCNPJ } from "@/utils/format";
import { ScopeSteps, scopeSteps, type ScopeStep } from "./ScopeSteps";
import General from "./General";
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
        (prefix) =>
          path === prefix.replace(/\.$/, "") || path.startsWith(prefix),
      ),
    ) ?? etapas[0]
  );
}

function getScopedErrorPath(path: string, etapa: ScopeStep) {
  for (const prefix of STEP_ERROR_PREFIXES[etapa]) {
    if (path === prefix || path.startsWith(prefix)) {
      return path.replace(prefix, "") || path;
    }
  }

  return path;
}

function escapeSelectorValue(value: string) {
  return typeof CSS !== "undefined" && typeof CSS.escape === "function"
    ? CSS.escape(value)
    : value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
}

function withStepPath(path: string, step: ScopeStep) {
  if (GLOBAL_ERROR_PREFIXES.some((prefix) => path.startsWith(prefix)))
    return path;
  const prefix = STEP_ERROR_PREFIXES[step][0];
  if (!prefix) return path;
  return path ? prefix + path : prefix.replace(/\.$/, "");
}

type Props = {
  form: EscopoForm;
  setForm: Dispatch<SetStateAction<EscopoForm>>;
  responsaveis?: ScopeResponsible[];
  onSave: (data: EscopoForm) => Promise<void> | void;
  onPublish: () => Promise<void> | void;
  status: "draft" | "published";
};

export default function ScopeWizard({
  form,
  setForm,
  responsaveis = [],
  onSave,
  onPublish,
  status,
}: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [attachmentsBusy, setAttachmentsBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const controlsBusy = saving || publishing || attachmentsBusy;
  const [lastSaved, setLastSaved] = useState(form);
  const [saveError, setSaveError] = useState("");
  const dirty = form !== lastSaved;
  const stepHeading = useRef<HTMLHeadingElement>(null);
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

  const previousStepRef = useRef(etapaAtual);
  useEffect(() => {
    if (previousStepRef.current === etapaAtual) return;
    previousStepRef.current = etapaAtual;
    if (!fieldFromUrl) {
      stepHeading.current?.focus({ preventScroll: true });
      stepHeading.current?.scrollIntoView({ block: "start" });
    }
  }, [etapaAtual, fieldFromUrl]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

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
    if (!fieldFromUrl || errorSheetOpen) return;

    const scopedPath = getScopedErrorPath(fieldFromUrl, etapaAtual);
    const guess = scopedPath.split(".").at(-1) ?? scopedPath;
    const candidates = [fieldFromUrl, scopedPath, guess].filter(Boolean);

    const timeout = window.setTimeout(() => {
      const field =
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

      const target =
        field?.querySelector<HTMLElement>("button, input, textarea, select") ??
        field ??
        stepHeading.current;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [etapaAtual, fieldFromUrl, errorSheetOpen]);

  const persist = useCallback(
    async (data: EscopoForm): Promise<boolean> => {
      setSaveError("");
      setSaving(true);
      try {
        const normalized = normalizeScopeCnaes(data);
        if (normalized !== data) {
          setForm((current) => current === data ? normalized : current);
        }
        await onSave(normalized);
        setLastSaved(normalized);
        return true;
      } catch (error) {
        setSaveError("Erro ao salvar");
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
    [onSave, setForm, showConflictFromCnpj],
  );

  function navigateToStep(nextStep: ScopeStep) {
    if (controlsBusy || etapaAtual === nextStep) return;
    const q = new URLSearchParams(searchParams.toString());
    q.set("step", nextStep);
    q.delete("field");
    router.push(`${pathname}?${q.toString()}`, { scroll: false });
  }

  async function proximaEtapa() {
    const result =
      etapaAtual === "ANEXOS"
        ? { ok: true, errors: {} }
        : validarEtapa(etapaAtual, form);
    setErrors(
      Object.fromEntries(
        Object.entries(result.errors).map(([path, message]) => [
          withStepPath(path, etapaAtual),
          message,
        ]),
      ),
    );

    if (!result.ok) {
      setErrorSheetOpen(true);
      return;
    }

    const nextStep = etapas[etapaAtualIndex + 1];
    if (!nextStep) return;

    const saved = await persist(form);
    if (!saved) return;
    navigateToStep(nextStep);
  }

  function etapaAnterior() {
    const previousStep = etapas[etapaAtualIndex - 1];
    if (!previousStep) return;

    navigateToStep(previousStep);
  }

  async function saveValidated() {
    const result = validarFormularioCompleto(form);
    setErrors(result.errors);

    if (!result.ok) {
      setErrorSheetOpen(true);
      return;
    }

    return persist(form);
  }

  async function salvarRascunho() {
    if (await saveValidated()) toast.success("Rascunho salvo com sucesso.");
  }

  async function publicar() {
    if (!(await saveValidated())) return;
    setPublishing(true);
    try {
      await onPublish();
      toast.success("Escopo publicado com sucesso.");
    } catch (error) {
      setSaveError("Erro ao publicar");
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
      setPublishing(false);
      return;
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
  const issues = new Set(
    errorEntries.map(([path]) => getStepForErrorPath(path, etapas)),
  );
  const scopedErrors = Object.fromEntries(
    errorEntries
      .filter(([path]) => getStepForErrorPath(path, etapas) === etapaAtual)
      .map(([path, message]) => [
        getScopedErrorPath(path, etapaAtual),
        message,
      ]),
  );

  function renderEtapa() {
    switch (etapaAtual) {
      case "ANEXOS":
        return (
          <ScopeAttachmentStep
            scopeId={scopeId}
            onBusyChange={setAttachmentsBusy}
          />
        );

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
        return <StepContatos form={form} errors={errors} onChange={setForm} />;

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

  const company = form.sobreEmpresa;
  const { icon: StepIcon, label } = scopeSteps[etapaAtual];
  const savedMessage = publishing
    ? "Publicando..."
    : saving
      ? "Salvando..."
      : saveError || (dirty ? "Alterações não salvas" : "Salvo");
  const SaveIcon =
    publishing || saving
      ? Loader2
      : saveError
        ? CircleAlert
        : dirty
          ? FilePenLine
          : Check;

  return (
    <div className="@container min-w-0 w-full bg-muted/30">
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-[1800px] flex-col gap-5">
        <div className="flex items-start gap-4 bg-card p-4 @lg:p-6 @5xl:px-8">
          <div className="hidden rounded-2xl bg-casco-red/10 p-3.5 text-primary @lg:block">
            <FilePenLine className="size-6" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-xl font-bold tracking-tight wrap-anywhere @lg:text-2xl">
                {company.razaoSocial?.trim() || "Novo escopo"}
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold",
                  status === "published"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                )}
              >
                <span className="size-1.5 rounded-full bg-current" />
                {status === "published" ? "Publicado" : "Rascunho"}
              </span>
            </div>
            {company.nomeResumido && (
              <p className="text-sm font-medium wrap-anywhere text-muted-foreground">
                {company.nomeResumido}
              </p>
            )}
            {company.cnpj && (
              <p className="text-sm tabular-nums text-muted-foreground">
                CNPJ {formatCNPJ(company.cnpj)}
              </p>
            )}
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 content-start items-start gap-4 px-3 @lg:px-6 @4xl:grid-cols-[minmax(0,1fr)_15rem] @4xl:gap-5 @5xl:px-8">
          <ScopeSteps
            steps={etapas}
            current={etapaAtual}
            onSelect={navigateToStep}
            disabled={controlsBusy}
            issues={issues}
          />
          <div className="min-w-0 rounded-2xl bg-card p-4 @lg:p-5 @4xl:order-first @5xl:p-6">
            <h2
              ref={stepHeading}
              tabIndex={-1}
              className={cn(
                "flex scroll-mt-48 items-center gap-2.5 text-lg font-semibold outline-none @4xl:scroll-mt-24",
                etapaAtual === "ANEXOS" ? "sr-only" : "mb-5",
              )}
            >
              <StepIcon className="size-5 text-primary" />
              {label}
            </h2>
            <fieldset
              disabled={saving || publishing}
              className="grid min-w-0 grid-cols-1 gap-4 disabled:opacity-75"
            >
              {renderEtapa()}
              {isFirstStep && <General form={form} onChange={setForm} />}
            </fieldset>
          </div>
        </div>
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 border-t bg-card px-3 py-3 @lg:px-6 @5xl:px-8">
          <span
            role="status"
            className={cn(
              "flex items-center gap-1.5 text-xs font-medium @lg:text-sm",
              saveError ? "text-destructive" : "text-muted-foreground",
            )}
          >
            <SaveIcon
              className={cn("size-4", (saving || publishing) && "animate-spin")}
            />
            {savedMessage}
          </span>
          <PageActions label="Ações do escopo" className="ml-auto">
            {!isFirstStep && (
              <PageAction
                onClick={etapaAnterior}
                disabled={controlsBusy}
                aria-label="Anterior"
                title="Anterior"
              >
                <ArrowLeft />
                <span className="hidden @lg:inline">Anterior</span>
              </PageAction>
            )}
            <PageAction
              onClick={salvarRascunho}
              disabled={controlsBusy}
              aria-label="Salvar rascunho"
              title="Salvar rascunho"
            >
              <Save /> Salvar<span className="hidden @md:inline">rascunho</span>
            </PageAction>
            <ActionDivider />
            {isLastStep ? (
              <PageAction primary onClick={publicar} disabled={controlsBusy}>
                Publicar <Send />
              </PageAction>
            ) : (
              <PageAction
                primary
                onClick={proximaEtapa}
                disabled={controlsBusy}
              >
                Próximo <ArrowRight />
              </PageAction>
            )}
          </PageActions>
        </div>
      </div>

      <Sheet open={errorSheetOpen} onOpenChange={setErrorSheetOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto bg-card sm:max-w-md"
        >
          <SheetHeader className="border-b p-5 pr-10">
            <SheetTitle>Pendências do escopo</SheetTitle>
            <SheetDescription>
              Selecione uma pendência para abrir a etapa correspondente.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 p-5">
            {errorEntries.map(([path, message]) => (
              <button
                key={path}
                type="button"
                className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 p-4 text-left hover:bg-muted"
                onClick={() => focusErrorAt(path)}
              >
                <span className="grid gap-1 text-sm wrap-anywhere">
                  <span className="font-semibold text-action">
                    {scopeSteps[getStepForErrorPath(path, etapas)].label}
                  </span>
                  {message}
                </span>
                <ArrowRight className="size-4 shrink-0" />
              </button>
            ))}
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
    </div>
  );
}
