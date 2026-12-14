import Image from "next/image";

// London skies, used only by the sign-in style pages (not by the public website).
const SKIES = {
  sunset: "thames-sunset",
  dusk: "river-dusk",
  city: "city-dusk",
} as const;

/** The photo panel beside the sign-in style forms, with the blurred sky behind the card. */
export default function AuthSide({ sky = "sunset" }: { sky?: keyof typeof SKIES }) {
  const name = SKIES[sky];
  return (
    <>
      <div className="pt-auth-bg" aria-hidden="true" style={{ backgroundImage: `url(/images/sky/${name}-blur.jpg)` }} />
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
