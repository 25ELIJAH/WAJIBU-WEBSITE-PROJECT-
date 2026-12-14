import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCards from "@/components/site/ArticleCards";
import Cta from "@/components/site/Cta";
import JsonLd from "@/components/site/JsonLd";
import PageHead from "@/components/site/PageHead";
import { PHOTOS } from "@/components/site/photos";
import { ARTICLES } from "@/lib/articles";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  return a ? { title: `${a.title} | WAJIBU`, description: a.summary, alternates: { canonical: `/insights/${slug}` } } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.summary,
          image: `${SITE_URL}${PHOTOS[a.photo].src}`,
          inLanguage: "en-GB",
          mainEntityOfPage: `${SITE_URL}/insights/${a.slug}`,
          author: { "@id": `${SITE_URL}/#organisation` },
          publisher: { "@id": `${SITE_URL}/#organisation` },
        }}
      />
      <PageHead crumbs={[["Insights", "/insights"], [a.title, `/insights/${a.slug}`]]} kicker={a.topic} title={a.title} lead={a.summary} photo={a.photo} />

      <article className="s">
        <div className="wrap">
          <div className="doc">
            {a.sections.map((s) => (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                <p>{s.text}</p>
              </section>
            ))}
            <h2>What to do now</h2>
            <ul>
              {a.actions.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="source">
              Source:{" "}
              <a href={a.source.href} target="_blank" rel="noopener noreferrer">
                {a.source.label}
              </a>
            </p>
            <p className="note">General information, not legal advice. Rules change, so check the current position before acting.</p>
            <p>
              <Link href="/insights#articles">All articles</Link>
            </p>
          </div>
        </div>
      </article>

      <section className="s">
        <div className="wrap">
          <div className="head">
            <h2>Read next</h2>
          </div>
          <ArticleCards limit={3} skip={a.slug} />
        </div>
      </section>

      <Cta title="Find out where you stand" text="Thirty minutes with a senior adviser. Confidential." />
    </>
  );
}
