import type { Metadata } from "next";
import ContactForms from "@/components/site/ContactForms";
import PageHead from "@/components/site/PageHead";
import { ADDRESS, EMAIL, HOURS, MAIL_HREF, PHONE, PHONE_HREF } from "@/components/site/contact-details";

export const metadata: Metadata = {
  title: "Contact | WAJIBU",
  description: "Enquiries, consultations and meetings with WAJIBU, London EC2A.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHead kicker="Contact" title="Let’s talk" lead="Confidential. In person in London or remote. We reply within one business day." view="96% 70%" />

      <section className="s">
        <div className="wrap split">
          <div>
            <h2>Samuel Orie</h2>
            <p className="note">Founder and CEO</p>
            <ul className="list">
              <li>{ADDRESS}</li>
              <li>
                <a href={MAIL_HREF} target="_blank" rel="noopener noreferrer">
                  {EMAIL}
                </a>
              </li>
              <li>
                <a href={PHONE_HREF}>{PHONE}</a>
              </li>
              <li>{HOURS}</li>
            </ul>
          </div>
          <ContactForms />
        </div>
      </section>
    </>
  );
}
