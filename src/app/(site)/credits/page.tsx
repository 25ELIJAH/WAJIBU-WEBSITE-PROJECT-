import type { Metadata } from "next";
import PageHead from "@/components/site/PageHead";
import { PHOTOS } from "@/components/site/photos";

export const metadata: Metadata = { title: "Photo credits | WAJIBU", description: "Credits for the London photographs on the WAJIBU website.", alternates: { canonical: "/credits" } };

export default function CreditsPage() {
  return (
    <>
      <PageHead kicker="Legal" title="Photo credits" lead="The London photographs on this website." photo="stPauls" />
      <section className="s">
        <div className="wrap">
          <p>Each photograph is from Wikimedia Commons, resized and cropped for this website.</p>
          <ul className="credits">
            {Object.values(PHOTOS).map(({ title, credit }) => (
              <li key={title}>
                <a href={credit.source} target="_blank" rel="noopener noreferrer">{title}</a>
                <span> by {credit.author}, </span>
                <a href={credit.licence.href} target="_blank" rel="noopener noreferrer">{credit.licence.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
