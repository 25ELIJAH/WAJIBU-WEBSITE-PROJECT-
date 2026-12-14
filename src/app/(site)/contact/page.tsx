import type { Metadata } from "next";
import ContactForms from "@/components/site/ContactForms";
import PageHead from "@/components/site/PageHead";
import { ADDRESS, EMAIL, HOURS, MAIL_HREF, PHONE, PHONE_HREF } from "@/components/site/contact-details";

export const metadata: Metadata = {
  title: "Contact WAJIBU | ESG Consultants in London EC2A",
  description: "Book a confidential ESG consultation with WAJIBU at 66 Paul Street, London EC2A, or online. We reply within one business day.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHead crumbs={[["Contact", "/contact"]]} kicker="Contact" title="Let’s talk" lead="Confidential. In person in London or remote. We reply within one business day." photo="westminster" />

      <section id="enquiry" className="s">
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
