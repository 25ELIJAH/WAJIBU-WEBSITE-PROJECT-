import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PHOTOS } from "@/components/site/photos";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import "./(site)/site.css";

export const metadata: Metadata = { title: "Page not found | WAJIBU", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="site">
      <Header />
      <main id="main">
        <section className="hero">
          <Image src={PHOTOS.westminster.src} alt="" fill priority sizes="100vw" className="hero-photo" />
          <div className="hero-shade" />
          <div className="wrap hero-words">
            <p className="kicker">404</p>
            <h1>Page not found</h1>
            <p className="lead">It may have moved or been removed.</p>
            <div className="actions">
              <Link href="/" className="btn">
                Back to home
              </Link>
              <Link href="/contact" className="more">
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
