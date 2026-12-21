import { start } from "./start";
import { scopes } from "./scopes";
import { tasks } from "./tasks";
import { admin } from "./admin";
import { reference } from "./reference";
import type { Topic } from "./types";

export const groups = [
  { name: "Primeiros passos", topics: start },
  { name: "Clientes e escopos", topics: scopes },
  { name: "Rotinas da equipe", topics: tasks },
  { name: "Administração", topics: admin },
  { name: "Suporte", topics: reference.slice(0, 1) },
  { name: "Referência técnica", topics: reference.slice(1) },
];

export const topics = groups.flatMap((group) => group.topics);

export function manualUrl(target: string) {
  const [slug, hash] = target.split("#");
  const base = slug === "inicio" ? "/documentacao" : "/documentacao/" + slug;
  return hash ? base + "#" + hash : base;
}

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function entries(topic: Topic) {
  return topic.sections.map((section) => ({
    slug: topic.slug,
    topic: topic.title,
    title: section.title,
    target: topic.slug + "#" + section.id,
    heading: normalize(section.sequence ? "Sequência " + section.title : section.title),
    body: normalize([
      topic.title, topic.intro, section.title, section.text, section.note,
      ...(section.sequence?.flat() ?? []),
      ...(section.steps ?? []), ...(section.bullets ?? []),
      ...(section.links?.map((link) => link.label) ?? []),
    ].join(" ")),
  }));
}

const index = topics.flatMap(entries);

export function searchGuide(query: string) {
  const phrase = normalize(query);
  if (!phrase) return [];
  const terms = phrase.split(" ");
  const rank = (entry: (typeof index)[number]) => {
    if (entry.heading.includes(phrase)) return 3;
    if (terms.every((word) => entry.heading.includes(word))) return 2;
    if (entry.body.includes(phrase)) return 1;
    return 0;
  };
  return index.filter((entry) => terms.every((word) => entry.body.includes(word)))
    .sort((a, b) => rank(b) - rank(a));
}
