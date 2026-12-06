import { http } from "@/lib/api/config/http";
import type {
  AttachmentUpload,
  ScopeAttachment,
  ScopeAttachmentList,
} from "@/lib/api/types/scope-attachment-api";

const path = (scopeId: string) =>
  `/scopes/${encodeURIComponent(scopeId)}/attachments`;

export const scopeAttachmentApi = {
  async list(scopeId: string) {
    return (await http.get<ScopeAttachmentList>(path(scopeId))).data;
  },
  async begin(scopeId: string, file: File) {
    const { data } = await http.post<{ uploads: AttachmentUpload[] }>(
      `${path(scopeId)}/uploads`,
      {
        files: [{ name: file.name, size: file.size }],
      },
    );
    return data.uploads[0];
  },
  async complete(scopeId: string, attachmentId: string) {
    return (
      await http.post<ScopeAttachment>(
        `${path(scopeId)}/${attachmentId}/complete`,
      )
    ).data;
  },
  async remove(scopeId: string, attachmentId: string) {
    await http.delete<void>(`${path(scopeId)}/${attachmentId}`);
  },
  async download(scopeId: string, attachmentId: string, preview = false) {
    return (
      await http.get<{ url: string }>(
        `${path(scopeId)}/${attachmentId}/download`,
        {
          params: preview ? { preview: true } : undefined,
        },
      )
    ).data.url;
  },
};

// Separate from the authenticated API client: never send the application JWT to GCS.
export function uploadAttachmentFile(
  file: File,
  grant: AttachmentUpload["upload"],
  progress: (percent: number) => void,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const finish = (error?: Error) => {
      signal.removeEventListener("abort", abort);
      if (error) reject(error);
      else resolve();
    };
    xhr.open("POST", grant.url);
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable)
        progress(Math.round((event.loaded * 100) / event.total));
    };
    xhr.onload = () =>
      finish(
        xhr.status >= 200 && xhr.status < 300
          ? undefined
          : new Error("Não foi possível enviar o arquivo. Tente novamente."),
      );
    xhr.onerror = () =>
      finish(new Error("Falha na conexão durante o envio. Tente novamente."));
    xhr.ontimeout = () =>
      finish(new Error("O envio demorou demais. Tente novamente."));
    xhr.onabort = () => finish(new Error("Envio interrompido."));
    const body = new FormData();
    for (const [key, value] of Object.entries(grant.fields))
      body.append(key, value);
    body.append("file", file);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      finish(new Error("Envio interrompido."));
      return;
    }
    xhr.send(body);
  });
}
