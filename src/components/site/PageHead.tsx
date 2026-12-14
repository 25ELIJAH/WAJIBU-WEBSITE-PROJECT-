import Image from "next/image";
import JsonLd, { trail } from "./JsonLd";
import { PHOTOS, type PhotoName } from "./photos";

/** The top of an inner page: a London view fading into the page below, with the title over it. */
export default function PageHead({ kicker, title, lead, photo, crumbs }: { kicker: string; title: string; lead: string; photo: PhotoName; crumbs?: [name: string, path: string][] }) {
  const { src, view } = PHOTOS[photo];
  return (
    <section className="ph">
      {crumbs && <JsonLd data={trail(...crumbs)} />}
      <Image src={src} alt="" fill priority sizes="100vw" style={{ objectFit: "cover", objectPosition: view }} />
      <div className="ph-shade" />
      <div className="wrap">
        <p className="kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </div>
    </section>
  );
}
