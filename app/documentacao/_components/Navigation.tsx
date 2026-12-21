"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRightLeft, ArrowUpRight, BookOpen, Boxes, Building2, Check, ChevronRight, CircleHelp,
  ClipboardList, Contact, FileDown, FilePenLine, FileSearch, History, KeyRound,
  LayoutDashboard, Link2, Menu, Network, Paperclip, Search, ShieldCheck, SlidersHorizontal,
  Users, Workflow, X, type LucideIcon,
} from "lucide-react";
import { groups, manualUrl, searchGuide, topics } from "../_content";

const icons: Record<string, LucideIcon> = {
  inicio: BookOpen, acesso: KeyRound, painel: LayoutDashboard, clientes: Users,
  "novo-escopo": FilePenLine, consulta: FileSearch, anexos: Paperclip,
  relatorios: FileDown, "alteracao-em-massa": SlidersHorizontal, historico: History,
  perfis: Contact, prepostos: ClipboardList, organizacao: Building2, duvidas: CircleHelp,
  arquitetura: Network, "validacao-api": ShieldCheck, dados: Boxes, sequencias: ArrowRightLeft, integracoes: Workflow,
};

function Contents({ slug }: { slug: string }) {
  const topic = topics.find((entry) => entry.slug === slug)!;
  const [current, setCurrent] = useState(topic.sections[0].id);
  useEffect(() => {
    const headings = topic.sections.map(({ id }) => document.getElementById(id));
    function update() {
      const above = headings.filter((heading) => heading && heading.getBoundingClientRect().top < 135);
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setCurrent(atEnd ? topic.sections[topic.sections.length - 1].id
        : above[above.length - 1]?.id ?? topic.sections[0].id);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [topic]);
  return (
    <nav aria-label="Nesta página" className="guide-toc">
      <b>Nesta página</b>
      {topic.sections.map(({ title, id }) => (
        <a key={id} href={"#" + id} aria-current={id === current ? "location" : undefined}>{title}</a>
      ))}
    </nav>
  );
}

function CopyUrl() {
  const [state, setState] = useState("Copiar link");
  useEffect(() => {
    if (state === "Copiar link") return;
    const timeout = window.setTimeout(() => setState("Copiar link"), 3000);
    return () => window.clearTimeout(timeout);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("Link copiado");
    } catch {
      setState("Copie o endereço do navegador");
    }
  }
  return (
    <button type="button" onClick={copy} title={state} aria-label={state} aria-live="polite">
      {state === "Link copiado" ? <Check /> : <Link2 />}
      <span>{state}</span>
    </button>
  );
}

export function Navigation({ slug, children }: { slug: string; children: ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const group = groups.find(({ topics }) => topics.some((item) => item.slug === slug));
  const results = searchGuide(query);

  function openSearch() {
    menu.current?.close();
    search.current?.showModal();
    field.current?.focus();
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const sidebar = (
    <>
      <div className="guide-brand">
        <Link href={manualUrl("inicio")} onClick={() => menu.current?.close()}>
          <Image src="/casco/logo-branco.png" width={145} height={30} alt="Grupo Casco" unoptimized />
        </Link>
        <button type="button" aria-label="Fechar menu" onClick={() => menu.current?.close()}><X /></button>
      </div>
      <button type="button" className="guide-search" onClick={openSearch}>
        <Search /> Buscar no manual <kbd>Ctrl K</kbd>
      </button>
      <nav aria-label="Tópicos do manual">
        {groups.map(({ name, topics }) => (
          <div key={name}>
            <p>{name}</p>
            {topics.map((entry) => {
              const Icon = icons[entry.slug] ?? BookOpen;
              return (
                <Link key={entry.slug} href={manualUrl(entry.slug)}
                  aria-current={slug === entry.slug ? "page" : undefined}
                  onClick={() => menu.current?.close()}>
                  <Icon aria-hidden />{entry.title}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </>
  );

  return (
    <div className="casco-guide">
      <a className="guide-skip" href="#conteudo">Ir para o conteúdo</a>
      <aside className="guide-side">{sidebar}</aside>
      <dialog className="guide-side" ref={menu} aria-label="Menu da documentação">{sidebar}</dialog>
      <div className="guide-reader">
        <header className="guide-bar">
          <button type="button" className="guide-mobile" aria-label="Abrir menu" onClick={() => menu.current?.showModal()}><Menu /></button>
          <Link href={manualUrl("inicio")}><BookOpen aria-hidden /> Documentação</Link>
          <span className="guide-crumb"><ChevronRight />{group?.name}</span>
          <div className="guide-tools">
            <button type="button" className="guide-mobile" aria-label="Buscar no manual" onClick={openSearch}><Search /></button>
            <CopyUrl />
            <Link href="/" prefetch={false}>Acessar plataforma <ArrowUpRight /></Link>
          </div>
        </header>
        <main className="guide-layout">
          {children}
          <Contents slug={slug} />
        </main>
      </div>
      <dialog ref={search} aria-label="Buscar no manual" className="guide-results" onClose={() => setQuery("")}>
        <div>
          <Search aria-hidden />
          <input ref={field} type="search" value={query} aria-label="Buscar por assunto"
            placeholder="Buscar por assunto…" onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                search.current?.querySelector("a")?.click();
              }
            }} />
          <button type="button" aria-label="Fechar busca" onClick={() => search.current?.close()}><X /></button>
        </div>
        <p role="status">{!query.trim() ? "Pesquise por uma tarefa, como publicar ou baixar Excel."
          : results.length ? "Seções encontradas: " + results.length : "Nenhuma seção encontrada. Tente outro termo."}</p>
        {results.map((hit) => (
          <Link key={hit.target} href={manualUrl(hit.target)} onClick={() => search.current?.close()}>
            <span><small>{hit.topic}</small>{hit.title}</span><ChevronRight />
          </Link>
        ))}
      </dialog>
    </div>
  );
}
