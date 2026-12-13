import Image from "next/image";

/** The top of an inner page: a London view fading into the page below, with the title over it. */
export default function PageHead({ kicker, title, lead, view }: { kicker: string; title: string; lead: string; view: string }) {
  return (
    <section className="ph">
      <Image src="/images/london.jpg" alt="" fill priority sizes="100vw" style={{ objectFit: "cover", objectPosition: view }} />
      <div className="ph-shade" />
      <div className="wrap">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </div>
    </section>
  );
}
