import Image from "next/image";
import Link from "next/link";
import { ADDRESS, EMAIL, MAIL_HREF, PAGES, PHONE, PHONE_HREF } from "./contact-details";
import NewsletterForm from "./NewsletterForm";

export default function Footer() {
  return (
    <footer className="ft">
      <div className="wrap ft-top">
        <div>
          <Link href="/" className="brand" aria-label="WAJIBU home">
            <Image src="/images/wajibu_logo.jpeg" alt="" width={44} height={44} />
            <span>WAJIBU</span>
          </Link>
          <address>
            <span>{ADDRESS}</span>
            <a href={MAIL_HREF} target="_blank" rel="noopener noreferrer">
              {EMAIL}
            </a>
            <a href={PHONE_HREF}>{PHONE}</a>
          </address>
        </div>
        <nav aria-label="Footer" className="ft-links">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href}>
              {p.label}
            </Link>
          ))}
          <Link href="/insights#articles">Articles</Link>
        </nav>
        <div className="ft-news">
          <p>ESG updates by email.</p>
          <NewsletterForm />
        </div>
      </div>
      <div className="wrap ft-base">
        <span>&copy; 2026 WAJIBU LTD. Registered in England, company number 17247586.</span>
        <span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/credits">Photo credits</Link>
          <Link href="/login">Portal login</Link>
        </span>
      </div>
    </footer>
  );
}
