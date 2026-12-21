import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Lightbulb } from "lucide-react";
import { manualUrl, topics } from "../_content";
import type { Topic } from "../_content/types";
import { Diagram } from "./Diagrams";
import { SequenceDiagram } from "./TechnicalDiagrams";
import { Navigation } from "./Navigation";

function emphasis(text: string) {
  return text.split("**").map((part, index) =>
    index % 2 ? <strong key={index}>{part}</strong> : part,
  );
}

export function Guide({ topic }: { topic: Topic }) {
  const index = topics.findIndex((item) => item.slug === topic.slug);
  const previous = topics[index - 1];
  const next = topics[index + 1];
  return (
    <Navigation key={topic.slug} slug={topic.slug}>
      <article className="guide-body" id="conteudo" tabIndex={-1}>
        <h1>{topic.title}</h1>
        <p className="guide-intro">{topic.intro}</p>
        {topic.sections.map(({ id, title, text, steps, bullets, diagram, sequence, note, links }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id}><a href={"#" + id}>{title}</a></h2>
            {text && <p>{emphasis(text)}</p>}
            {diagram && <Diagram type={diagram} />}
            {sequence && <SequenceDiagram title={title} messages={sequence} />}
            {steps && <ol>{steps.map((step) => <li key={step}>{emphasis(step)}</li>)}</ol>}
            {bullets && <ul>{bullets.map((item) => <li key={item}>{emphasis(item)}</li>)}</ul>}
            {note && <aside className="guide-tip"><Lightbulb aria-hidden /><p>{emphasis(note)}</p></aside>}
            {links && (
              <div className="guide-links">
                {links.map(({ target, label }) => (
                  <Link key={target} href={manualUrl(target)}>
                    {label} <ChevronRight aria-hidden />
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
        <nav aria-label="Continuar a leitura" className="guide-next">
          {previous && (
            <Link href={manualUrl(previous.slug)}>
              <small><ArrowLeft /> Anterior</small>{previous.title}
            </Link>
          )}
          {next && (
            <Link rel="next" href={manualUrl(next.slug)}>
              <small>Próximo <ArrowRight /></small>{next.title}
            </Link>
          )}
        </nav>
      </article>
    </Navigation>
  );
}
