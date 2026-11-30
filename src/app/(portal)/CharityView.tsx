import { parseSectors } from "@/lib/portal/constants";
import { getSectorLabels } from "@/lib/portal/sectors";

type Charity = {
  id: string;
  registeredNumber: string | null;
  summary: string;
  sectors: string;
  featured: boolean;
  organisation: { name: string; country: string };
  photos: { id: string; file: string; caption: string }[];
};

/** A charity's profile page: a green heading block, then the story on the left and the key facts on the right. */
export default async function CharityView({ charity, children }: { charity: Charity; children?: React.ReactNode }) {
  const sectors = parseSectors(charity.sectors);
  const labels = await getSectorLabels();
  const [lead, ...rest] = charity.photos;
  const alt = (p: { caption: string }) => p.caption || `${charity.organisation.name} photo`;
  return (
    <>
      <header className="pt-hero">
        <p className="pt-hero-kicker">
          Charity profile
          {charity.featured && <span className="pt-featured-inline">Featured</span>}
        </p>
        <h1 className="pt-title">{charity.organisation.name}</h1>
        <p className="pt-hero-meta">
          {charity.organisation.country}
          {sectors.length > 0 && <span aria-hidden="true"> · </span>}
          {sectors.map((s) => labels[s] ?? s).join(", ")}
        </p>
      </header>
      {children}
      <div className="pt-profile">
        <section aria-labelledby="about">
          <h2 id="about" className="pt-h2">About</h2>
          <p className="pt-prose">{charity.summary || "WAJIBU is preparing this profile."}</p>
          {lead && (
            <figure className="pt-lead">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/portal/photo/${lead.file}`} alt={alt(lead)} />
              {lead.caption && <figcaption>{lead.caption}</figcaption>}
            </figure>
          )}
          {rest.length > 0 && (
            <div className="pt-gallery">
              {rest.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={`/api/portal/photo/${p.file}`} alt={alt(p)} loading="lazy" />
              ))}
            </div>
          )}
        </section>
        <aside className="pt-facts" aria-label="Key facts">
          <dl>
            <dt>Registered charity number</dt>
            <dd>{charity.registeredNumber || "Not provided"}</dd>
            <dt>Country</dt>
            <dd>{charity.organisation.country}</dd>
            <dt>Sectors</dt>
            <dd>
              {sectors.length ? (
                <span className="pt-tags">
                  {sectors.map((s) => (
                    <span key={s} className="pt-tag">{labels[s] ?? s}</span>
                  ))}
                </span>
              ) : (
                "Not yet categorised"
              )}
            </dd>
          </dl>
        </aside>
      </div>
    </>
  );
}
