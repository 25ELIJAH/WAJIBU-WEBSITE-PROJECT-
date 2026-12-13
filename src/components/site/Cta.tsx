import Link from "next/link";

export default function Cta({ title, text, button = "Book a consultation" }: { title: string; text: string; button?: string }) {
  return (
    <section className="s s-deep cta">
      <div className="wrap">
        <h2>{title}</h2>
        <p className="lead">{text}</p>
        <Link href="/contact" className="btn">
          {button}
        </Link>
      </div>
    </section>
  );
}
