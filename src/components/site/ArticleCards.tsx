import Image from "next/image";
import Link from "next/link";
import { ARTICLES } from "@/lib/articles";
import { PHOTOS } from "./photos";

export default function ArticleCards({ limit = ARTICLES.length, skip }: { limit?: number; skip?: string }) {
  return (
    <div className="cards">
      {ARTICLES.filter((a) => a.slug !== skip)
        .slice(0, limit)
        .map((a) => (
          <article key={a.slug} className="card pic">
            <span className="pic-frame">
              <Image src={PHOTOS[a.photo].src} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" />
            </span>
            <div className="pic-body">
              <p className="meta">{a.topic}</p>
              <h3>{a.title}</h3>
              <p>{a.summary}</p>
              <Link href={`/insights/${a.slug}`} className="more">
                Read article
              </Link>
            </div>
          </article>
        ))}
    </div>
  );
}
