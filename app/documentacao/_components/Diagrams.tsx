import Link from "next/link";
import { ArrowDown, ArrowUpRight, Database, FileText, FolderOpen, History, Monitor, Server, Users } from "lucide-react";
import type { Section } from "../_content/types";
import { manualUrl } from "../_content";

export function Diagram({ type }: { type: NonNullable<Section["diagram"]> }) {
  if (type === "data") {
    return (
      <figure className="guide-flow">
        <figcaption><Users /> Cliente</figcaption>
        <ArrowDown aria-hidden />
        <strong><FileText /> Nenhum ou um escopo</strong>
        <div className="guide-branches">
          <div><Users /><b>Atribuições e serviços</b><span>Vínculos do atendimento</span></div>
          <div><History /><b>Versões</b><span>Uma cópia por versão</span></div>
        </div>
      </figure>
    );
  }
  if (type === "client") {
    return (
      <figure className="guide-flow">
        <figcaption><Users /> Busque o CNPJ em Clientes</figcaption>
        <ArrowDown aria-hidden />
        <strong>Já existe um escopo vinculado?</strong>
        <div className="guide-branches">
          <Link href={manualUrl("consulta#secoes")}>
            <span>Sim</span>
            <b>Abrir o escopo <ArrowUpRight /></b>
          </Link>
          <Link href={manualUrl("novo-escopo#empresa")}>
            <span>Não</span>
            <b>Criar um escopo <ArrowUpRight /></b>
          </Link>
        </div>
      </figure>
    );
  }
  return (
    <figure className="guide-flow">
      <figcaption><Monitor /> Interface · Next.js e React</figcaption>
      <ArrowDown aria-hidden />
      <strong><Server /> API · Python e Flask</strong>
      <div className="guide-branches">
        <div><Database /><b>PostgreSQL</b><span>Cadastros e versões</span></div>
        <div><FolderOpen /><b>Cloud Storage</b><span>Documentos anexados</span></div>
      </div>
    </figure>
  );
}
