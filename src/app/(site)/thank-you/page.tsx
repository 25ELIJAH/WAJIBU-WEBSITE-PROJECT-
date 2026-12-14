import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PHOTOS } from "@/components/site/photos";

export const metadata: Metadata = { title: "Thank you | WAJIBU", robots: { index: false } };

const MESSAGES: Record<string, [string, string]> = {
  newsletter: ["You are on the list", "New briefs will arrive by email."],
  enquiry: ["Enquiry received", "We reply within one business day."],
  consultation: ["Booking request sent", "We will confirm and send calendar details within one business day."],
  meeting: ["Meeting request sent", "We will confirm your slot within 24 hours on business days."],
};

/** Where every form on the site lands once it has gone through. */
export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const [title, text] = MESSAGES[(await searchParams).for ?? ""] ?? ["Thank you", "Your message has been received."];
  return (
    <section className="hero">
      <Image src={PHOTOS.buckingham.src} alt="" fill priority sizes="100vw" className="hero-photo" />
      <div className="hero-shade" />
      <div className="wrap hero-words">
        <p className="kicker">Thank you</p>
        <h1>{title}</h1>
        <p className="lead">{text}</p>
        <div className="actions">
          <Link href="/" className="btn">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
