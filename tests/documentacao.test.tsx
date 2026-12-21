import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import LoginPage from "@/app/(auth)/login/page";
import Documentation from "@/app/documentacao/page";
import { Guide } from "@/app/documentacao/_components/Guide";
import { manualUrl, searchGuide, topics } from "@/app/documentacao/_content";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/lib/api/hooks/use-auth", () => ({ loginWithPassword: vi.fn() }));

afterEach(cleanup);

describe("Documentação pública", () => {
  it("abre o guia no rodapé sem submeter ou substituir a tela de login", () => {
    const { container } = render(<LoginPage />);
    const link = within(container.querySelector("footer")!).getByRole("link", {
      name: /Documentação da plataforma/,
    });
    expect(link.getAttribute("href")).toBe("/documentacao");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.closest("form")).toBeNull();
  });

  it("oferece os dois caminhos para um CNPJ sem exigir uma sessão", () => {
    render(<Documentation />);
    const article = within(screen.getByRole("article"));
    expect(article.getByRole("link", { name: /Abrir o escopo/ }).getAttribute("href"))
      .toBe("/documentacao/consulta#secoes");
    expect(article.getByRole("link", { name: /Criar um escopo/ }).getAttribute("href"))
      .toBe("/documentacao/novo-escopo#empresa");
  });

  it("encontra termos do procedimento sem acentos e aponta à seção correta", () => {
    expect(searchGuide("transferencia")[0].target).toBe("relatorios#transferencia");
    expect(searchGuide("tag operacao editar").map((item) => item.target))
      .toContain("perfis#edicao");
    render(<Documentation />);
    const dialog = document.querySelector<HTMLDialogElement>("dialog.guide-results")!;
    const menu = document.querySelector<HTMLDialogElement>("dialog.guide-side")!;
    // jsdom não implementa os métodos nativos de <dialog>.
    menu.close = () => menu.removeAttribute("open");
    dialog.showModal = () => dialog.setAttribute("open", "");
    dialog.close = () => dialog.removeAttribute("open");
    const search = screen.getAllByRole("button", { name: /Buscar no manual/ })[0];
    fireEvent.click(search);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "baixar excel" } });
    expect(within(dialog).getAllByRole("link").some(
      (item) => item.getAttribute("href") === "/documentacao/relatorios#transferencia",
    )).toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Fechar busca" }));
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("localiza os diagramas e explica as duas gravações da publicação em ordem de leitura", () => {
    expect(searchGuide("DER")[0].target).toBe("dados#relacoes");
    const publication = searchGuide("sequencia publicacao")[0];
    expect(manualUrl(publication.target)).toBe("/documentacao/sequencias#publicacao");
    render(<Guide topic={topics.find((topic) => topic.slug === publication.slug)!} />);
    const article = within(screen.getByRole("article"));
    expect(article.getAllByRole("img", { name: /Sequência:/ })).toHaveLength(3);
    const section = within(article.getByRole("region", { name: "Publicação de um escopo" }));
    const transcript = section.getByText("Ver descrição em texto").closest("details")!;
    fireEvent.click(within(transcript).getByText("Ver descrição em texto"));
    expect(transcript.open).toBe(true);
    expect(transcript.textContent).toMatch(/PUT .*Confirma a edição.*POST .*publish.*Confirma a versão/);
  });

  it("mantém únicos os endereços e resolve todos os links, inclusive os fluxos e o índice", () => {
    const urls = new Set<string>();
    for (const topic of topics) {
      const url = manualUrl(topic.slug);
      expect(urls.has(url)).toBe(false);
      urls.add(url);
      for (const { id } of topic.sections) {
        expect(urls.has(url + "#" + id)).toBe(false);
        urls.add(url + "#" + id);
      }
    }
    for (const topic of topics) {
      const { container, unmount } = render(<Guide topic={topic} />);
      for (const link of container.querySelectorAll<HTMLAnchorElement>("a")) {
        const href = link.getAttribute("href")!;
        if (href === "/" || href === "#conteudo") continue;
        const url = href.startsWith("#") ? manualUrl(topic.slug) + href : href;
        expect(urls, url).toContain(url);
      }
      unmount();
    }
  });
});
