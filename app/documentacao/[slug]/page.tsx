import { notFound } from "next/navigation";
import { Guide } from "../_components/Guide";
import { topics } from "../_content";

type Props = { params: Promise<{ slug: string }> };
const articles = topics.filter((topic) => topic.slug !== "inicio");

export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

async function article({ params }: Props) {
  const { slug } = await params;
  return articles.find((topic) => topic.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const topic = await article(props);
  return { title: topic.title, description: topic.intro };
}

export default async function ArticlePage(props: Props) {
  return <Guide topic={await article(props)} />;
}
