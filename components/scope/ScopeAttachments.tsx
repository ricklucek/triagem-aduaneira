"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  File,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Loader2,
  RotateCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import {
  scopeAttachmentApi,
  uploadAttachmentFile,
} from "@/lib/api/services/scope-attachments";
import {
  useScopeAttachments,
  type ScopeAttachmentResource,
} from "@/lib/api/hooks/use-scope-attachments";
import type {
  AttachmentLimits,
  AttachmentUpload,
  ScopeAttachment,
} from "@/lib/api/types/scope-attachment-api";
import { AxiosError } from "@/lib/vendor/axios";
import { cn } from "@/lib/utils";

function fileSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

function FileIcon({ name, large = false }: { name: string; large?: boolean }) {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const Icon =
    extension === "xml"
      ? FileCode2
      : /^(xls|xlsx|csv)$/.test(extension)
        ? FileSpreadsheet
        : /^(jpg|jpeg|png|webp)$/.test(extension)
          ? FileImage
          : /^(pdf|txt|doc|docx|ppt|pptx)$/.test(extension)
            ? FileText
            : File;
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col items-center justify-center rounded-xl border bg-muted/40",
        large ? "size-24 gap-2" : "size-12 gap-0.5",
        extension === "pdf"
          ? "text-red-600 dark:text-red-400"
          : /^(xls|xlsx|csv)$/.test(extension)
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-blue-700 dark:text-blue-400",
      )}
      aria-hidden="true"
    >
      <Icon className={large ? "size-9" : "size-5"} />
      <span className="text-[9px] font-bold uppercase">
        {extension.slice(0, 5) || "Arquivo"}
      </span>
    </div>
  );
}

type QueueItem = {
  id: string;
  file: File;
  status: "waiting" | "uploading" | "confirming" | "done" | "error";
  progress: number;
  error?: string;
};

function AttachmentUploader({
  scopeId,
  limits,
  onChanged,
  onBusyChange,
}: {
  scopeId: string;
  limits: AttachmentLimits;
  onChanged: () => Promise<void>;
  onBusyChange: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const busyCallback = useRef(onBusyChange);
  const controllers = useRef(new Set<AbortController>());
  const plans = useRef(
    new Map<string, { grant: AttachmentUpload; uploaded: boolean }>(),
  );

  useEffect(() => {
    busyCallback.current = onBusyChange;
  }, [onBusyChange]);

  useEffect(() => {
    mounted.current = true;
    const activeControllers = controllers.current;
    return () => {
      mounted.current = false;
      for (const controller of activeControllers) controller.abort();
      busyCallback.current(false);
    };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function update(id: string, changes: Partial<QueueItem>) {
    if (mounted.current)
      setQueue((current) =>
        current.map((item) =>
          item.id === id ? { ...item, ...changes } : item,
        ),
      );
  }

  async function run(items: QueueItem[]) {
    if (busyRef.current || !items.length) return;
    busyRef.current = true;
    setBusy(true);
    onBusyChange(true);
    const pending = [...items];
    async function worker() {
      let item: QueueItem | undefined;
      while (mounted.current && (item = pending.shift())) {
        const current = item;
        const controller = new AbortController();
        controllers.current.add(controller);
        try {
          update(current.id, {
            status: "uploading",
            progress: 0,
            error: undefined,
          });
          let plan = plans.current.get(current.id);
          if (!plan) {
            plan = {
              grant: await scopeAttachmentApi.begin(scopeId, current.file),
              uploaded: false,
            };
            plans.current.set(current.id, plan);
          }
          if (!mounted.current) break;
          if (!plan.uploaded) {
            try {
              await uploadAttachmentFile(
                current.file,
                plan.grant.upload,
                (progress) => update(current.id, { progress }),
                controller.signal,
              );
              plan.uploaded = true;
            } catch (error) {
              // A retry gets a fresh grant; an interrupted upload never becomes visible.
              plans.current.delete(current.id);
              void scopeAttachmentApi
                .remove(scopeId, plan.grant.id)
                .catch(() => undefined);
              throw error;
            }
          }
          if (!mounted.current) break;
          update(current.id, { status: "confirming", progress: 100 });
          await scopeAttachmentApi.complete(scopeId, plan.grant.id);
          plans.current.delete(current.id);
          update(current.id, { status: "done", progress: 100 });
        } catch (error) {
          if (error instanceof AxiosError && error.status === 410)
            plans.current.delete(current.id);
          update(current.id, {
            status: "error",
            error:
              error instanceof Error
                ? error.message
                : "Falha ao enviar arquivo.",
          });
        } finally {
          controllers.current.delete(controller);
        }
      }
    }
    try {
      await Promise.all(
        Array.from({ length: Math.min(3, items.length) }, worker),
      );
      if (mounted.current) await onChanged();
    } finally {
      busyRef.current = false;
      if (mounted.current) {
        setBusy(false);
        onBusyChange(false);
      }
    }
  }

  function select(files: FileList | File[]) {
    if (busyRef.current) return;
    if (files.length > limits.max_batch) {
      toast.error(`Selecione até ${limits.max_batch} arquivos por vez.`);
      return;
    }
    const accepted: QueueItem[] = [];
    for (const file of Array.from(files)) {
      const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
      if (!limits.extensions.includes(extension)) {
        toast.error(`${file.name}: formato não permitido.`);
      } else if (!file.size || file.size > limits.max_bytes) {
        toast.error(
          `${file.name}: selecione um arquivo de até ${fileSize(limits.max_bytes)} e com conteúdo.`,
        );
      } else
        accepted.push({
          id: crypto.randomUUID(),
          file,
          status: "waiting",
          progress: 0,
        });
    }
    setQueue((current) => [
      ...current.filter((item) => item.status !== "done"),
      ...accepted,
    ]);
    void run(accepted);
  }

  async function discard(item: QueueItem) {
    const plan = plans.current.get(item.id);
    if (plan) {
      try {
        await scopeAttachmentApi.remove(scopeId, plan.grant.id);
      } catch {
        toast.error("Não foi possível cancelar o envio. Tente novamente.");
        return;
      }
      plans.current.delete(item.id);
    }
    setQueue((current) => current.filter((row) => row.id !== item.id));
  }

  return (
    <div className="grid gap-4">
      <input
        ref={input}
        type="file"
        multiple
        accept={limits.extensions.join(",")}
        className="hidden"
        aria-label="Selecionar arquivos para anexar"
        onChange={(event) => {
          if (event.target.files) select(event.target.files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!busy) select(event.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-44 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-60",
          dragging
            ? "border-action bg-action/10"
            : "border-border bg-muted/20 hover:border-action hover:bg-muted/40",
        )}
      >
        <UploadCloud className="size-9 text-muted-foreground" />
        <span className="font-semibold">
          {busy
            ? "Enviando arquivos..."
            : "Arraste os arquivos ou clique para selecionar"}
        </span>
        <span className="text-sm text-muted-foreground">
          Até {limits.max_batch} arquivos por seleção ·{" "}
          {fileSize(limits.max_bytes)} por arquivo
        </span>
        <span className="max-w-lg text-xs text-muted-foreground">
          PDF, XML, planilhas, documentos, textos e imagens
        </span>
      </button>
      {queue.length ? (
        <div className="grid gap-2" aria-live="polite">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-xl border p-3"
            >
              <FileIcon name={item.file.name} />
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-medium">
                  {item.file.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fileSize(item.file.size)}
                </p>
                {item.status === "uploading" ? (
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`Enviando ${item.file.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.progress}
                  >
                    <div
                      className="h-full bg-action transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                ) : null}
                {item.status === "confirming" ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Confirmando arquivo...
                  </p>
                ) : null}
                {item.status === "waiting" ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Aguardando envio...
                  </p>
                ) : null}
                {item.error ? (
                  <p role="alert" className="mt-1 text-xs text-destructive">
                    {item.error}
                  </p>
                ) : null}
              </div>
              {item.status === "done" ? (
                <CheckCircle2
                  className="size-5 shrink-0 text-emerald-600"
                  aria-label="Arquivo enviado"
                />
              ) : item.status === "error" ? (
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busy}
                    title="Tentar novamente"
                    aria-label={`Tentar enviar ${item.file.name} novamente`}
                    onClick={() => void run([item])}
                  >
                    <RotateCw className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busy}
                    aria-label={`Cancelar envio de ${item.file.name}`}
                    onClick={() => void discard(item)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function AttachmentThumbnail({
  scopeId,
  file,
}: {
  scopeId: string;
  file: ScopeAttachment;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (file.content_type.startsWith("image/")) {
      void scopeAttachmentApi
        .download(scopeId, file.id, true)
        .then((result) => {
          if (active) setUrl(result);
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [scopeId, file.id, file.content_type]);
  return (
    <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-muted/30">
      {url /* eslint-disable-next-line @next/next/no-img-element -- short-lived, authenticated GCS URL */ ? (
        <img
          src={url}
          alt={`Prévia de ${file.name}`}
          className="h-full w-full object-contain"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setUrl(null)}
        />
      ) : (
        <FileIcon name={file.name} large />
      )}
    </div>
  );
}

export function ScopeAttachments({
  scopeId,
  resource,
  inlineUpload = false,
  uploadOpen = false,
  onUploadOpenChange,
  onBusyChange,
}: {
  scopeId: string;
  resource: ScopeAttachmentResource;
  inlineUpload?: boolean;
  uploadOpen?: boolean;
  onUploadOpenChange?: (open: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { data, error, isLoading, mutate } = resource;
  const [gallery, setGallery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState<ScopeAttachment | null>(null);
  const [removing, setRemoving] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  function changeBusy(value: boolean) {
    setBusy(value);
    onBusyChange?.(value);
  }
  async function download(file: ScopeAttachment) {
    setDownloading(file.id);
    try {
      const url = await scopeAttachmentApi.download(scopeId, file.id);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.referrerPolicy = "no-referrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível baixar o arquivo.",
      );
    } finally {
      setDownloading(null);
    }
  }
  async function remove() {
    if (!toRemove || removing) return;
    setRemoving(true);
    try {
      await scopeAttachmentApi.remove(scopeId, toRemove.id);
      setToRemove(null);
      await mutate();
      toast.success("Anexo removido.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível remover o anexo.",
      );
    } finally {
      setRemoving(false);
    }
  }

  const uploader = data?.can_manage ? (
    <AttachmentUploader
      scopeId={scopeId}
      limits={data.limits}
      onChanged={mutate}
      onBusyChange={changeBusy}
    />
  ) : null;

  return (
    <div className="grid gap-4" data-export-ignore>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            Anexos{data ? ` (${data.items.length})` : ""}
          </h3>
          <p className="text-sm text-muted-foreground">
            Documentos complementares do cliente. O envio é opcional.
          </p>
        </div>
        <div className="flex items-center gap-1 print:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Atualizar anexos"
            disabled={busy || isLoading}
            onClick={() => void mutate()}
          >
            <RotateCw className={cn("size-4", isLoading && "animate-spin")} />
          </Button>
          <Button
            type="button"
            variant={gallery ? "ghost" : "secondary"}
            size="icon"
            aria-label="Visualização em lista"
            aria-pressed={!gallery}
            onClick={() => setGallery(false)}
          >
            <List className="size-4" />
          </Button>
          <Button
            type="button"
            variant={gallery ? "secondary" : "ghost"}
            size="icon"
            aria-label="Visualização em galeria"
            aria-pressed={gallery}
            onClick={() => setGallery(true)}
          >
            <LayoutGrid className="size-4" />
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar os anexos. Tente atualizar a lista.
        </p>
      ) : null}
      {isLoading && !data ? (
        <p className="text-sm text-muted-foreground">Carregando anexos...</p>
      ) : null}
      {data && !data.enabled ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          O envio de anexos está indisponível no momento.
        </p>
      ) : null}
      {inlineUpload ? uploader : null}
      {data && !data.items.length ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border p-8 text-center text-muted-foreground">
          <FolderOpen className="size-8" />
          <p className="text-sm">Nenhum anexo adicionado.</p>
        </div>
      ) : null}
      <div
        className={
          gallery ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-2"
        }
      >
        {(data?.items ?? []).map((file) => (
          <article
            key={file.id}
            className={cn(
              "rounded-xl border bg-background p-3",
              gallery ? "grid gap-3" : "flex flex-wrap items-center gap-3",
            )}
          >
            {gallery ? (
              <AttachmentThumbnail scopeId={scopeId} file={file} />
            ) : (
              <FileIcon name={file.name} />
            )}
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-semibold">{file.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {fileSize(file.size_bytes)} · {file.uploaded_by.name}
              </p>
              {file.uploaded_at ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(file.uploaded_at).toLocaleString("pt-BR")}
                </p>
              ) : null}
            </div>
            <div className="flex items-center justify-end gap-1 print:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(downloading)}
                onClick={() => void download(file)}
                aria-label={`Baixar ${file.name}`}
              >
                {downloading === file.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                Baixar
              </Button>
              {data?.can_manage ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={busy || removing}
                  aria-label={`Remover ${file.name}`}
                  onClick={() => setToRemove(file)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {!inlineUpload ? (
        <Dialog
          open={uploadOpen}
          onOpenChange={(open) => {
            if (!busy) onUploadOpenChange?.(open);
          }}
        >
          <DialogContent
            className="max-h-[85vh] overflow-y-auto sm:max-w-2xl"
            showCloseButton={!busy}
          >
            <DialogHeader>
              <DialogTitle>Adicionar anexos</DialogTitle>
              <DialogDescription>
                Envie documentos para este escopo sem alterar sua publicação.
              </DialogDescription>
            </DialogHeader>
            {uploader ?? (
              <p className="text-sm text-muted-foreground">
                O envio não está disponível para este escopo.
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => onUploadOpenChange?.(false)}
              >
                Concluir
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
      <Dialog
        open={Boolean(toRemove)}
        onOpenChange={(open) => {
          if (!open && !removing) setToRemove(null);
        }}
      >
        <DialogContent showCloseButton={!removing}>
          <DialogHeader>
            <DialogTitle>Remover anexo</DialogTitle>
            <DialogDescription>
              Remover “{toRemove?.name}” deste escopo? O arquivo deixará de
              aparecer para os usuários.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={removing}
              onClick={() => setToRemove(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={removing}
              onClick={() => void remove()}
            >
              {removing ? "Removendo..." : "Remover anexo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ScopeAttachmentStep({
  scopeId,
  onBusyChange,
}: {
  scopeId: string;
  onBusyChange: (busy: boolean) => void;
}) {
  const resource = useScopeAttachments(scopeId || null);
  return (
    <ScopeAttachments
      scopeId={scopeId}
      resource={resource}
      inlineUpload
      onBusyChange={onBusyChange}
    />
  );
}
