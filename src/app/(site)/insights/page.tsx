import type { Metadata } from "next";
import PageHead from "@/components/site/PageHead";
import NewsletterForm from "@/components/site/NewsletterForm";

export const metadata: Metadata = {
  title: "Insights | WAJIBU",
  description: "FCA enforcement, CSRD and Modern Slavery Act developments, plainly explained.",
  alternates: { canonical: "/insights" },
};

const TOPICS = [
  ["FCA enforcement", "Multi firm supervisory work is live, with public remediation and board attestation."],
  ["CSRD beyond the EU", "Groups with EU subsidiaries and €150M+ EU turnover may be in scope, wherever the parent is."],
  ["Modern Slavery Act", "Boards are expected to show documented supply chain risk management."],
  ["Anti-Greenwashing Rule", "ESG 4.3.1R is in force. Every sustainability claim must be fair, clear and not misleading."],
  ["Consumer Duty", "Boards attest every year. Firms without evidence face supervisory action."],
  ["Investor scrutiny", "Social measures now affect financing terms and the cost of capital."],
];

export default function InsightsPage() {
  return (
    <>
      <PageHead kicker="Insights" title="Enforcement, plainly explained" lead="Written by practitioners who work inside these rules every day." view="45% 45%" />

      <section className="s">
        <div className="wrap">
          <div className="head">
            <h2>Six topics</h2>
            <p className="lead">Each piece starts with a real client problem.</p>
          </div>
          <ul className="rows">
            {TOPICS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="notify" className="s s-deep">
        <div className="wrap split">
          <div>
            <h2>Be first to read it</h2>
          </div>
          <div>
            <p className="lead">Each new brief by email, monthly and free. Unsubscribe at any time.</p>
            <div className="actions">
              <NewsletterForm button="Notify me" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
