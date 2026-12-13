import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { ScopeAttachments } from "@/components/scope/ScopeAttachments";
import { toast } from "@/components/ui/toast";
import {
  scopeAttachmentApi,
  uploadAttachmentFile,
} from "@/lib/api/services/scope-attachments";
import type { ScopeAttachmentResource } from "@/lib/api/hooks/use-scope-attachments";
import type { ScopeAttachment } from "@/lib/api/types/scope-attachment-api";

vi.mock("@/lib/api/services/scope-attachments", () => ({
  scopeAttachmentApi: {
    list: vi.fn(),
    begin: vi.fn(),
    complete: vi.fn(),
    remove: vi.fn(),
    download: vi.fn(),
  },
  uploadAttachmentFile: vi.fn(),
}));
vi.mock("@/components/ui/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const item: ScopeAttachment = {
  id: "existing",
  name: "Planilha.xlsx",
  content_type:
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  size_bytes: 123,
  uploaded_at: "2026-12-06T12:00:00Z",
  uploaded_by: { id: "commercial", name: "Comercial" },
};

function resource(
  manage = true,
  items: ScopeAttachment[] = [],
): ScopeAttachmentResource {
  return {
    data: {
      enabled: true,
      can_manage: manage,
      items,
      limits: {
        max_bytes: 25 * 1024 * 1024,
        max_batch: 10,
        max_files: 100,
        extensions: [".pdf", ".csv", ".xlsx", ".xml"],
      },
    },
    isLoading: false,
    error: undefined,
    mutate: vi.fn().mockResolvedValue(undefined),
  };
}

const pdf = () =>
  new File(["%PDF-1.7\n"], "Contrato.pdf", { type: "application/pdf" });
const csv = () => new File(["a,b\n1,2\n"], "Tabela.csv", { type: "text/csv" });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(scopeAttachmentApi.begin).mockImplementation(
    async (_scope, file) => ({
      id: file.name,
      name: file.name,
      upload: {
        url: "https://storage.example.invalid/",
        fields: { key: `pending/${file.name}` },
      },
    }),
  );
  vi.mocked(scopeAttachmentApi.complete).mockResolvedValue(item);
  vi.mocked(scopeAttachmentApi.remove).mockResolvedValue(undefined);
  vi.mocked(uploadAttachmentFile).mockImplementation(
    async (_file, _grant, progress) => {
      progress(50);
      progress(100);
    },
  );
});
afterEach(cleanup);

describe("anexos de escopos", () => {
  it("permite selecionar XML conforme os formatos retornados pela API", async () => {
    render(
      <ScopeAttachments scopeId="scope" resource={resource()} inlineUpload />,
    );
    const input = screen.getByLabelText("Selecionar arquivos para anexar");
    expect(input.getAttribute("accept")).toContain(".xml");
    const file = new File(["<documento/>"], "Nota Fiscal.XML", {
      type: "application/xml",
    });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Anexo enviado."),
    );
    expect(scopeAttachmentApi.begin).toHaveBeenCalledWith("scope", file);
    expect(screen.queryByText("Nota Fiscal.XML")).toBeNull();
  });

  it("libera a navegação do formulário se o usuário sair da etapa durante um envio", async () => {
    vi.mocked(uploadAttachmentFile).mockImplementation(
      (_file, _grant, _progress, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener(
            "abort",
            () => reject(new Error("Interrompido")),
            { once: true },
          );
        }),
    );
    const busy = vi.fn();
    const view = render(
      <ScopeAttachments
        scopeId="scope"
        resource={resource()}
        inlineUpload
        onBusyChange={busy}
      />,
    );
    fireEvent.change(screen.getByLabelText("Selecionar arquivos para anexar"), {
      target: { files: [pdf()] },
    });
    await waitFor(() => expect(uploadAttachmentFile).toHaveBeenCalledTimes(1));
    expect(busy).toHaveBeenLastCalledWith(true);
    view.unmount();
    expect(busy).toHaveBeenLastCalledWith(false);
    expect(scopeAttachmentApi.complete).not.toHaveBeenCalled();
  });

  it("seleciona vários arquivos e confirma cada envio sem publicar o formulário", async () => {
    const data = resource();
    const busy = vi.fn();
    render(
      <ScopeAttachments
        scopeId="scope"
        resource={data}
        inlineUpload
        onBusyChange={busy}
      />,
    );
    fireEvent.change(screen.getByLabelText("Selecionar arquivos para anexar"), {
      target: { files: [pdf(), csv()] },
    });
    await waitFor(() =>
      expect(scopeAttachmentApi.complete).toHaveBeenCalledTimes(2),
    );
    await waitFor(() => expect(busy).toHaveBeenLastCalledWith(false));
    expect(uploadAttachmentFile).toHaveBeenCalledTimes(2);
    expect(data.mutate).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("2 anexos enviados.");
    expect(screen.queryByText("Contrato.pdf")).toBeNull();
    expect(screen.queryByText("Tabela.csv")).toBeNull();
  });

  it("aceita drag/drop e repete apenas o arquivo que falhou", async () => {
    let failed = false;
    vi.mocked(uploadAttachmentFile).mockImplementation(async (file) => {
      if (file.name === "Tabela.csv" && !failed) {
        failed = true;
        throw new Error("Conexão interrompida");
      }
    });
    render(
      <ScopeAttachments scopeId="scope" resource={resource()} inlineUpload />,
    );
    fireEvent.drop(
      screen.getByRole("button", { name: /Arraste os arquivos/ }),
      { dataTransfer: { files: [pdf(), csv()] } },
    );
    await screen.findByRole("alert");
    const retry = await screen.findByRole("button", {
      name: "Tentar enviar Tabela.csv novamente",
    });
    await waitFor(() => expect(retry.hasAttribute("disabled")).toBe(false));
    fireEvent.click(retry);
    await waitFor(() =>
      expect(scopeAttachmentApi.complete).toHaveBeenCalledTimes(2),
    );
    expect(
      vi
        .mocked(uploadAttachmentFile)
        .mock.calls.filter(([file]) => file.name === "Contrato.pdf"),
    ).toHaveLength(1);
    expect(
      vi
        .mocked(uploadAttachmentFile)
        .mock.calls.filter(([file]) => file.name === "Tabela.csv"),
    ).toHaveLength(2);
  });

  it("repete somente a confirmação se o arquivo já chegou ao armazenamento", async () => {
    vi.mocked(scopeAttachmentApi.complete).mockRejectedValueOnce(
      new Error("Falha temporária ao confirmar"),
    );
    render(
      <ScopeAttachments scopeId="scope" resource={resource()} inlineUpload />,
    );
    fireEvent.change(screen.getByLabelText("Selecionar arquivos para anexar"), {
      target: { files: [pdf()] },
    });
    const retry = await screen.findByRole("button", {
      name: "Tentar enviar Contrato.pdf novamente",
    });
    await waitFor(() => expect(retry.hasAttribute("disabled")).toBe(false));
    fireEvent.click(retry);
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Anexo enviado."),
    );
    expect(scopeAttachmentApi.complete).toHaveBeenCalledTimes(2);
    expect(scopeAttachmentApi.begin).toHaveBeenCalledTimes(1);
    expect(uploadAttachmentFile).toHaveBeenCalledTimes(1);
  });

  it("usuário de consulta vê os arquivos e a galeria sem ações de manutenção", () => {
    render(
      <ScopeAttachments
        scopeId="scope"
        resource={resource(false, [item])}
        inlineUpload
      />,
    );
    expect(screen.getByText("Planilha.xlsx")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Baixar Planilha.xlsx" }),
    ).toBeTruthy();
    expect(
      screen.queryByLabelText("Selecionar arquivos para anexar"),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Remover Planilha.xlsx" }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Visualização em galeria" }),
    );
    expect(
      screen
        .getByRole("button", { name: "Visualização em galeria" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByText("xlsx")).toBeTruthy();
  });

  it("só remove o arquivo depois da confirmação", async () => {
    const data = resource(true, [item]);
    render(<ScopeAttachments scopeId="scope" resource={data} inlineUpload />);
    fireEvent.click(
      screen.getByRole("button", { name: "Remover Planilha.xlsx" }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(scopeAttachmentApi.remove).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Remover anexo" }),
    );
    await waitFor(() =>
      expect(scopeAttachmentApi.remove).toHaveBeenCalledWith(
        "scope",
        "existing",
      ),
    );
    await waitFor(() => expect(data.mutate).toHaveBeenCalledTimes(1));
  });

  it("recusa arquivos inválidos sem impedir a abertura da etapa opcional", () => {
    render(
      <ScopeAttachments scopeId="scope" resource={resource()} inlineUpload />,
    );
    expect(
      screen.getByRole("button", { name: /Arraste os arquivos/ }),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Selecionar arquivos para anexar"), {
      target: {
        files: [new File(["<html>"], "index.html"), new File([], "vazio.pdf")],
      },
    });
    expect(scopeAttachmentApi.begin).not.toHaveBeenCalled();
    expect(uploadAttachmentFile).not.toHaveBeenCalled();
  });
});
