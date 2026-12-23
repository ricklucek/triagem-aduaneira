import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import ScopeWizard from "@/components/scope/ScopeWizard";
import { ExportacaoSchema, ServicosExportacaoSchema } from "@/domain/scope/schema";
import { escopoFormDefault } from "@/domain/scope/defaults";
import type { EscopoForm } from "@/domain/scope/types";

const state = vi.hoisted(() => ({
  query: "",
  push: vi.fn(),
  lookup: vi.fn(),
  save: vi.fn(),
  publish: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ scopeId: "s1" }),
  usePathname: () => "/scope/s1",
  useSearchParams: () => new URLSearchParams(state.query),
  useRouter: () => ({ push: state.push, replace: vi.fn() }),
}));
vi.mock("@/lib/api/services/public", () => ({
  publicApi: { lookupCompanyByCnpj: state.lookup },
}));
vi.mock("@/lib/api/services/clients", () => ({
  clientsApi: { listClients: async () => ({ items: [] }) },
}));
vi.mock("@/components/scope/ScopeAttachments", () => ({
  ScopeAttachmentStep: () => <p>Envio de arquivos</p>,
}));

function Editor({ initial = escopoFormDefault }: { initial?: EscopoForm }) {
  const [form, setForm] = useState(initial);
  return (
    <ScopeWizard
      form={form}
      setForm={setForm}
      onSave={state.save}
      onPublish={state.publish}
      status="draft"
    />
  );
}

function companyDraft() {
  const form = structuredClone(escopoFormDefault);
  Object.assign(form.sobreEmpresa, {
    razaoSocial: "Empresa de teste",
    cnpj: "11223344000100",
    enderecoCompletoEscritorio: "Rua de teste, 1",
    responsavelComercial: "comercial",
  });
  return form;
}

beforeEach(() => {
  state.query = "";
  vi.clearAllMocks();
  // O jsdom não implementa a rolagem agendada ao abrir uma etapa por campo.
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

describe("Manutenção do escopo", () => {
  it("mantém os dados cadastrados e não substitui uma edição feita durante a busca de CNPJ", async () => {
    const initial = structuredClone(escopoFormDefault);
    initial.sobreEmpresa.cnpj = "11223344000100";
    initial.sobreEmpresa.razaoSocial = "Empresa cadastrada";
    let resolve!: (data: object) => void;
    state.lookup.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    render(<Editor initial={initial} />);
    expect(state.lookup).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/^CNPJ/), {
      target: { value: "99887766000100" },
    });
    fireEvent.change(screen.getByLabelText(/^Razão Social/), {
      target: { value: "Nome revisado" },
    });
    resolve({
      razao_social: "Sugestão",
      inscricaoEstadual: "Isento",
      logradouro: "Rua A",
      bairro: "Sul",
      numero: "1",
      municipio: "Curitiba",
      uf: "PR",
      cep: "11111111",
    });
    await screen.findByDisplayValue("Isento");
    expect(screen.getByDisplayValue("Nome revisado")).toBeTruthy();
    expect(state.lookup).toHaveBeenCalledTimes(1);
  });

  it("preserva o CNAE do cartão CNPJ e o secundário sem código ao avançar", async () => {
    const initial = companyDraft();
    render(<Editor initial={initial} />);
    const main = screen.getByLabelText(/^CNAE principal/);
    const secondary = screen.getByLabelText(/^CNAEs secundários/);
    const activity = "Comércio atacadista de alimentos para animais";
    const description = "Outros representantes comerciais e agentes do comércio especializado em produtos não especificados anteriormente";
    fireEvent.change(main, { target: { value: "46.23-1-09 - " + activity } });
    fireEvent.blur(main);
    expect(screen.getByDisplayValue("46.23-1-09 - " + activity)).toBeTruthy();
    fireEvent.change(secondary, { target: { value: description } });
    expect(screen.getByText(/atividades sem código/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    await waitFor(() => expect(state.push).toHaveBeenCalled());
    expect(state.save.mock.calls[0][0].sobreEmpresa).toMatchObject({
      cnaePrincipal: "46.23-1-09 - " + activity,
      cnaeSecundario: description,
    });
  });

  it("aponta a linha original de um código incompleto e não salva a etapa", async () => {
    const initial = companyDraft();
    initial.sobreEmpresa.cnaePrincipal = "Comércio atacadista";
    initial.sobreEmpresa.cnaeSecundario = "Serviços\n\n123456 - Atividade";
    render(<Editor initial={initial} />);
    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(sheet.getByText(/Linha 3: Confira os 7 dígitos/)).toBeTruthy();
    expect(state.save).not.toHaveBeenCalled();
    expect(state.push).not.toHaveBeenCalled();
  });

  it("publica sem reformatar CNAEs legados de uma etapa não visitada", async () => {
    state.query = "step=ANEXOS";
    const initial = companyDraft();
    initial.sobreEmpresa.cnaePrincipal = "Comércio atacadista";
    const secondary = "4618499 - Representantes\n4623-1/09 - Comércio\nServiços 24 horas";
    initial.sobreEmpresa.cnaeSecundario = secondary;
    initial.operacao.tipos = ["EXPORTACAO"];
    initial.operacao.exportacao = ExportacaoSchema.parse({
      analistaDA: ["analista"], produtosExportados: "Peças",
    });
    const disabled = { habilitado: false };
    initial.servicos.exportacao = ServicosExportacaoSchema.parse({
      despachoAduaneiroExportacao: { ...disabled, tipoValor: "" },
      assessoria: { ...disabled, tipoValor: "" },
      preposto: disabled,
      certificadoOrigem: disabled,
      certificadoFitossanitario: disabled,
      outrosCertificados: disabled,
      freteInternacional: disabled,
      seguroInternacional: disabled,
      freteRodoviario: disabled,
    });
    render(<Editor initial={initial} />);
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(state.publish).toHaveBeenCalledOnce());
    expect(state.save.mock.calls[0][0].sobreEmpresa).toMatchObject({
      cnaePrincipal: "Comércio atacadista",
      cnaeSecundario: secondary,
    });
  });

  it("altera as etapas conforme as operações, sem salvar só por trocar de seção", () => {
    state.query = "step=OPERACAO";
    render(<Editor />);
    const nav = within(
      screen.getByRole("navigation", { name: "Etapas do escopo" }),
    );
    expect(
      nav.queryByRole("button", { name: "Serviços Importação" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Importação" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Exportação" }));
    expect(nav.getByText("Etapa 3 de 9")).toBeTruthy();
    fireEvent.click(nav.getByRole("button", { name: "Serviços Exportação" }));
    expect(state.push.mock.calls[0][0]).toBe(
      "/scope/s1?step=SERVICOS_EXPORTACAO",
    );
    expect(state.save).not.toHaveBeenCalled();
  });

  it.each(["TRANSFERECIA", "TRANSFERENCIA"] as const)(
    "aceita contas em lista e observação vazia em %s sem publicar",
    async (preferencia) => {
      state.query = "step=FINANCEIRO&field=financeiro.preferencia&origem=lista";
      const initial = structuredClone(escopoFormDefault);
      initial.financeiro.preferencia = preferencia;
      initial.financeiro.dadosBancariosClienteDevolucaoSaldo[0].banco =
        "Banco Exemplo";
      render(<Editor initial={initial} />);
      expect(screen.getByDisplayValue("Banco Exemplo")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Adicionar conta" }));
      fireEvent.click(screen.getByRole("button", { name: "Próximo" }));
      await waitFor(() => expect(state.push).toHaveBeenCalled());
      expect(state.push.mock.calls[0][0]).toBe(
        "/scope/s1?step=ANEXOS&origem=lista",
      );
      expect(
        state.save.mock.calls[0][0].financeiro
          .dadosBancariosClienteDevolucaoSaldo,
      ).toHaveLength(2);
      expect(state.publish).not.toHaveBeenCalled();
    },
  );

  it("leva uma pendência à etapa correta e não publica o formulário incompleto", async () => {
    state.query = "step=ANEXOS";
    render(<Editor />);
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    const sheet = within(await screen.findByRole("dialog"));
    fireEvent.click(
      sheet.getByRole("button", {
        name: /Operação Selecione ao menos uma operação/,
      }),
    );
    expect(state.push.mock.calls[0][0]).toBe(
      "/scope/s1?step=OPERACAO&field=operacao.tipos",
    );
    expect(state.save).not.toHaveBeenCalled();
    expect(state.publish).not.toHaveBeenCalled();
  });
});
