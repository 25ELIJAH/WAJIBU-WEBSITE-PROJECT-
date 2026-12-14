import type { Metadata } from "next";
import PageHead from "@/components/site/PageHead";
import { PHOTOS } from "@/components/site/photos";

export const metadata: Metadata = { title: "Photo credits | WAJIBU", description: "Credits for the London photographs on the WAJIBU website.", alternates: { canonical: "/credits" } };

const commons = "https://commons.wikimedia.org/wiki/File:";
const by2 = { name: "CC BY 2.0", href: "https://creativecommons.org/licenses/by/2.0/" };
const cc0 = { name: "CC0", href: "https://creativecommons.org/publicdomain/zero/1.0/" };

// The skies on the portal sign-in pages (see AuthSide).
const SKIES = [
  { title: "I Love Sunsets, I Love London", credit: { author: "Drew de F Fawkes", licence: by2, source: commons + "I_Love_Sunsets,_I_Love_London_(explored_14-02-2022)_-_Flickr_-_Drew_de_F_Fawkes.jpg" } },
  { title: "London at dusk over the Thames", credit: { author: "Pierre Blaché", licence: cc0, source: commons + "London_-_Flickr_-_Pierre_Blach%C3%A9.jpg" } },
  { title: "City of London at dusk", credit: { author: "Pierre Blaché", licence: cc0, source: commons + "London_-_Flickr_-_Pierre_Blach%C3%A9_(1).jpg" } },
];

export default function CreditsPage() {
  return (
    <>
      <PageHead kicker="Legal" title="Photo credits" lead="The London photographs on this website." photo="stPauls" />
      <section className="s">
        <div className="wrap">
          <p>Each photograph is from Wikimedia Commons, resized and cropped for this website.</p>
          <ul className="credits">
            {[...Object.values(PHOTOS), ...SKIES].map(({ title, credit }) => (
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
