import Image from "next/image";

// London skies, used only by the sign-in style pages (not by the public website).
const SKIES = {
  dusk: "river-dusk",
  city: "city-dusk",
} as const;

/** The sky for the sign-in style pages: a photo panel on wide screens, the whole background on phones and tablets. */
export default function AuthSide({ sky = "dusk" }: { sky?: keyof typeof SKIES }) {
  const name = SKIES[sky];
  return (
    <>
      <div className="pt-auth-bg" aria-hidden="true" style={{ "--sky": `url(/images/sky/${name}.jpg)`, "--sky-blur": `url(/images/sky/${name}-blur.jpg)` } as React.CSSProperties} />
      <section className="pt-auth-side" aria-label="About the portal">
        <div className="pt-photo">
          <Image src={`/images/sky/${name}.jpg`} alt="" fill priority sizes="(max-width: 900px) 100vw, 640px" />
          <p className="pt-chip-glass c1"><b>Approved by WAJIBU</b>Every charity and company</p>
          <p className="pt-chip-glass c2"><b>Stays private</b>Charities see counts, never company names</p>
          <p className="pt-pill">Introductions made personally</p>
        </div>
      </section>
    </>
  );
}
