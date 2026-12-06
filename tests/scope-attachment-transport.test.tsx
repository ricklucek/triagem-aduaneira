import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadAttachmentFile } from "@/lib/api/services/scope-attachments";

class FakeXHR {
  static last: FakeXHR;
  status = 201;
  upload: {
    onprogress?: (event: {
      lengthComputable: boolean;
      loaded: number;
      total: number;
    }) => void;
  } = {};
  onload?: () => void;
  onerror?: () => void;
  ontimeout?: () => void;
  onabort?: () => void;
  open = vi.fn();
  setRequestHeader = vi.fn();
  send = vi.fn();
  abort = vi.fn(() => this.onabort?.());
  constructor() {
    FakeXHR.last = this;
  }
}

afterEach(() => vi.unstubAllGlobals());

describe("transporte direto dos anexos", () => {
  it("envia multipart ao bucket com progresso, sem o JWT da plataforma", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    const file = new File(["document"], "document.pdf");
    const progress = vi.fn();
    const promise = uploadAttachmentFile(
      file,
      {
        url: "https://bucket.example.invalid",
        fields: { key: "pending/file", policy: "signed-policy" },
      },
      progress,
      new AbortController().signal,
    );
    const xhr = FakeXHR.last;
    expect(xhr.open).toHaveBeenCalledWith(
      "POST",
      "https://bucket.example.invalid",
    );
    const form = xhr.send.mock.calls[0][0] as FormData;
    expect(form.get("key")).toBe("pending/file");
    expect(form.get("policy")).toBe("signed-policy");
    expect((form.get("file") as File).name).toBe(file.name);
    expect([...form.keys()].at(-1)).toBe("file");
    expect(xhr.setRequestHeader).not.toHaveBeenCalled();
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
    expect(progress).toHaveBeenCalledWith(50);
    xhr.onload?.();
    await expect(promise).resolves.toBeUndefined();
  });

  it("informa falha quando o bucket rejeita a política", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    const promise = uploadAttachmentFile(
      new File(["a"], "a.txt"),
      { url: "https://bucket.example.invalid", fields: {} },
      vi.fn(),
      new AbortController().signal,
    );
    FakeXHR.last.status = 403;
    FakeXHR.last.onload?.();
    await expect(promise).rejects.toThrow("Não foi possível enviar");
  });

  it("interrompe o envio quando o componente é desmontado", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    const controller = new AbortController();
    const promise = uploadAttachmentFile(
      new File(["a"], "a.txt"),
      { url: "https://bucket.example.invalid", fields: {} },
      vi.fn(),
      controller.signal,
    );
    controller.abort();
    await expect(promise).rejects.toThrow("Envio interrompido");
    expect(FakeXHR.last.abort).toHaveBeenCalledTimes(1);
  });
});
