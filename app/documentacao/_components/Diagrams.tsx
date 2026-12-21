import Link from "next/link";
import { ArrowDown, ArrowUpRight, Database, FolderOpen, Monitor, Server, Users } from "lucide-react";
import { manualUrl } from "../_content";

export function Diagram({ type }: { type: "architecture" | "client" }) {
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
      <figcaption><Monitor /> Interface web</figcaption>
      <ArrowDown aria-hidden />
      <strong><Server /> API da plataforma</strong>
      <div className="guide-branches">
        <div><Database /><b>Banco relacional</b><span>Cadastros e versões</span></div>
        <div><FolderOpen /><b>Armazenamento privado</b><span>Documentos anexados</span></div>
      </div>
    </figure>
  );
}
