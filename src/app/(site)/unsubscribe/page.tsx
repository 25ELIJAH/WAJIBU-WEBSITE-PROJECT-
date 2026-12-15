import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PHOTOS } from "@/components/site/photos";
import { db } from "@/lib/portal/db";
import { validUnsubscribe } from "@/lib/portal/unsubscribe";

export const metadata: Metadata = { title: "Unsubscribe | WAJIBU", robots: { index: false } };
export const dynamic = "force-dynamic";

async function confirm(formData: FormData) {
  "use server";
  const email = String(formData.get("e") ?? "").trim().toLowerCase();
  if (email && validUnsubscribe(email, String(formData.get("t") ?? ""))) await db.subscriber.deleteMany({ where: { email } });
  redirect("/unsubscribe?done=1");
}

/** The page behind the Unsubscribe link in every newsletter. Nothing is removed until the button is pressed. */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; done?: string }> }) {
  const { e = "", t = "", done } = await searchParams;
  const ok = !!e && !!t && validUnsubscribe(e, t);
  return (
    <section className="hero">
      <Image src={PHOTOS.buckingham.src} alt="" fill priority sizes="100vw" className="hero-photo" />
      <div className="hero-shade" />
      <div className="wrap hero-words">
        <p className="kicker">Newsletter</p>
        {done ? (
          <>
            <h1>You are unsubscribed</h1>
            <p className="lead">No more briefs will be sent to that address.</p>
          </>
        ) : ok ? (
          <>
            <h1>Unsubscribe</h1>
            <p className="lead">Stop WAJIBU briefs going to {e}.</p>
            <form action={confirm} className="actions">
              <input type="hidden" name="e" value={e} />
              <input type="hidden" name="t" value={t} />
              <button type="submit" className="btn">Confirm</button>
            </form>
          </>
        ) : (
          <>
            <h1>Link not valid</h1>
            <p className="lead">Use the link in the latest email, or write to Admin1@wajibu.uk.</p>
          </>
        )}
        <div className="actions">
          <Link href="/" className="more">Back to home</Link>
        </div>
      </div>
    </section>
  );
}
