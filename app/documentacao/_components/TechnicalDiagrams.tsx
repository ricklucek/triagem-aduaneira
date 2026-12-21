import type { ReactNode } from "react";
import type { Exchange, Participant } from "../_content/types";

function Drawing({ title, height, children, description }: {
  title: string;
  height: number;
  children: ReactNode;
  description: ReactNode;
}) {
  return (
    <figure className="guide-drawing">
      <div className="guide-canvas" role="region" aria-label={title} tabIndex={0}>
        <svg viewBox={"0 0 720 " + height} role="img" aria-label={title}>
          {children}
        </svg>
      </div>
      <figcaption>
        <details>
          <summary>Ver descrição em texto</summary>
          {description}
        </details>
      </figcaption>
    </figure>
  );
}

const actors: Participant[] = ["Pessoa", "Interface", "API", "PostgreSQL"];
const lane = (actor: Participant) => 78 + actors.indexOf(actor) * 188;

export function SequenceDiagram({ title, messages }: { title: string; messages: Exchange[] }) {
  const height = 70 + messages.length * 42;

  return (
    <Drawing title={"Sequência: " + title} height={height} description={
      <ol>
        {messages.map(([from, to, message], index) => (
          <li key={index}><strong>{from} para {to}:</strong> {message}</li>
        ))}
      </ol>
    }>
      {actors.map((actor) => (
        <g key={actor} transform={"translate(" + lane(actor) + ",0)"}>
          <path d={"M0 48 V" + (height - 14)} stroke="var(--muted-foreground)" strokeDasharray="4 5" opacity=".55" />
          <rect x="-60" y="12" width="120" height="36" rx="8" fill={actor === "API" ? "var(--tint)" : "var(--muted)"} />
          <text y="35" textAnchor="middle" fontWeight="650" fill={actor === "API" ? "var(--primary)" : "var(--foreground)"}>{actor}</text>
        </g>
      ))}
      {messages.map(([from, to, message], index) => {
        const x = lane(from);
        const end = lane(to);
        const reply = end < x;
        const color = reply ? "var(--muted-foreground)" : "var(--primary)";
        return (
          <g key={index} transform={"translate(0," + (85 + index * 42) + ")"}>
            <text x={(x + end) / 2} y="-9" textAnchor="middle" fontSize="13">{message}</text>
            <line x1={x} x2={end} stroke={color} strokeWidth="1.5" strokeDasharray={reply ? "5 4" : undefined} />
            <path transform={"translate(" + end + ",0) scale(" + (reply ? -1 : 1) + ",1)"}
              d="M0 0 -8 -4 -8 4Z" fill={color} />
          </g>
        );
      })}
    </Drawing>
  );
}

const entities = [
  { label: "Cliente", x: 12, y: 14, fields: ["CNPJ", "Razão social", "Nome resumido"] },
  { label: "Versão", x: 272, y: 14, fields: ["FK Escopo", "Número", "Cópia publicada"] },
  { label: "Anexo", x: 532, y: 14, fields: ["FK Escopo", "Nome do arquivo", "Situação"] },
  { label: "Atribuição", x: 12, y: 230, fields: ["FK Escopo", "FK Usuário", "Função"] },
  { label: "Escopo", x: 272, y: 230, fields: ["FK Cliente", "Situação", "Versão atual"] },
  { label: "Serviço do escopo", x: 532, y: 230, fields: ["FK Escopo", "FK Item do catálogo", "Habilitado"] },
  { label: "Usuário", x: 12, y: 446, fields: ["Nome", "Perfil", "Setor"] },
  { label: "Item do catálogo", x: 532, y: 446, fields: ["Código", "Nome", "Operação"] },
];

const relations = [
  { path: "M100 150 V190 H301 V230", start: [109, 171, "0..1"], end: [259, 219, "0..1"],
    text: "Um cliente pode ter no máximo um escopo e um escopo pode ter no máximo um cliente." },
  { path: "M360 150 V230", start: [369, 171, "0..N"], end: [369, 219, "1"],
    text: "Um escopo pode ter várias versões. Cada versão pertence a um único escopo." },
  { path: "M620 150 V190 H419 V230", start: [629, 171, "0..N"], end: [428, 219, "0..1"],
    text: "Um escopo pode ter vários anexos. Cada anexo se vincula a no máximo um escopo." },
  { path: "M188 298 H272", start: [195, 289, "0..N"], end: [255, 289, "1"],
    text: "Um escopo pode ter várias atribuições. Cada atribuição se refere a um escopo." },
  { path: "M100 366 V446", start: [109, 387, "0..N"], end: [109, 435, "1"],
    text: "Um usuário pode receber várias atribuições. Cada atribuição indica um usuário." },
  { path: "M448 298 H532", start: [456, 289, "1"], end: [493, 289, "0..N"],
    text: "Um escopo pode ter vários serviços. Cada vínculo de serviço pertence a um escopo." },
  { path: "M620 366 V446", start: [629, 387, "0..N"], end: [629, 435, "1"],
    text: "Cada serviço do escopo indica um item do catálogo. Esse item pode aparecer em vários escopos." },
] as const;

export function EntityDiagram() {
  return (
    <Drawing title="DER dos escopos" height={598} description={
      <>
        <ul>{relations.map(({ text }) => <li key={text}>{text}</li>)}</ul>
        <ul>{entities.map(({ label, fields }) => (
          <li key={label}><strong>{label}:</strong> PK ID, {fields.join(", ")}.</li>
        ))}</ul>
      </>
    }>
      {relations.map(({ path, start, end }) => (
        <g key={path}>
          <path d={path} stroke="var(--muted-foreground)" fill="none" strokeWidth="1.4" />
          {[start, end].map(([x, y, cardinality]) => (
            <text key={x + ":" + y} x={x} y={y} fontWeight="600" fontSize="13">{cardinality}</text>
          ))}
        </g>
      ))}
      {entities.map(({ label, x, y, fields }) => (
        <g key={label} transform={"translate(" + x + "," + y + ")"}>
          <rect width="176" height="136" rx="10" fill="var(--card)"
            stroke={label === "Escopo" ? "var(--primary)" : "var(--border)"} />
          <rect x="1" y="1" width="174" height="35" rx="9" fill={label === "Escopo" ? "var(--tint)" : "var(--muted)"} />
          <text x="12" y="24" fontWeight="650">{label}</text>
          {["PK ID", ...fields].map((field, i) => {
            const key = field.match(/^(PK|FK) /)?.[1];
            return (
              <text key={field} x="12" y={56 + i * 22} fontSize="13">
                {key && <tspan fill="var(--primary)" fontWeight="650" fontSize="11">{key}</tspan>}
                <tspan dx={key ? 7 : 0}>{key ? field.slice(3) : field}</tspan>
              </text>
            );
          })}
        </g>
      ))}
      <g transform="translate(272,465)" fontSize="13">
        <text fontWeight="650" fill="var(--primary)">Cardinalidade</text>
        <text y="26">1 · Exatamente um</text>
        <text y="50">0..1 · Nenhum ou um</text>
        <text y="74">0..N · Nenhum ou vários</text>
      </g>
    </Drawing>
  );
}
