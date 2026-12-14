import type { Metadata } from "next";
import Link from "next/link";
import Cta from "@/components/site/Cta";
import JsonLd from "@/components/site/JsonLd";
import PageHead from "@/components/site/PageHead";

export const metadata: Metadata = {
  title: "ESG Compliance Services: Audit, Framework, Reporting | WAJIBU",
  description: "ESG gap analysis, framework design, policy writing, evidence packs, audits, training and retained advisory for UK regulated businesses.",
  alternates: { canonical: "/services" },
};

const CORE = [
  {
    id: "diagnose",
    name: "Diagnose",
    title: "Know where you stand before a regulator does",
    text: "Your position mapped against FCA obligations and CSRD reach, with each gap rated for the board.",
    gets: ["Regulatory obligation map", "Prioritised gap analysis", "Exposure assessment", "Board briefing", "Remediation roadmap tied to deadlines"],
    who: "UK regulated businesses that need to understand their obligations.",
    time: "3 to 6 weeks",
    button: "Book your assessment",
  },
  {
    id: "architect",
    name: "Architect",
    title: "Build a framework that stands up",
    text: "Governance, policies and controls designed to hold under Section 166 and investor scrutiny.",
    gets: ["Governance framework for Consumer Duty, CSRD or Modern Slavery Act", "Policies and procedures", "Board and operational ownership map", "Control testing schedule", "Board briefing pack"],
    who: "Financial services, listed, private equity backed firms and government contractors.",
    time: "6 to 10 weeks, with 12 months of support available",
    button: "Build your framework",
  },
  {
    id: "evidence",
    name: "Evidence",
    title: "Prove what you have done",
    text: "Board papers, audit trails and reporting in the form regulators and investors accept.",
    gets: ["Compliance evidence report", "Audit trail documentation", "Modern Slavery Act statement", "CSRD or sustainability disclosure report", "Board summary of open items"],
    who: "Organisations facing a review, due diligence or annual reporting.",
    time: "4 to 8 weeks, faster for regulatory deadlines",
    button: "Build your evidence pack",
  },
];

const MORE = [
  ["ESG training", "Board masterclasses, management workshops and staff e-learning, in person or online."],
  ["ESG audits", "Independent review of performance, data, disclosure and greenwashing risk, with a 90 day plan. 4 to 10 weeks."],
  ["ESG advisory", "A retained senior adviser for your board, deals, investors and difficult moments."],
];

const SECTORS = ["Financial services", "Property and real estate", "Manufacturing", "Private equity", "Public sector", "Energy and utilities", "Retail and consumer", "Professional services"];

const PLANS = ["Strategy", "Compliance", "Full suite", "Reporting", "Audits"];
const COMPARE: [string, string[]][] = [
  ["Materiality assessment", ["Yes", "", "Yes", "", "Yes"]],
  ["Regulatory gap analysis", ["", "Yes", "Yes", "", "Yes"]],
  ["ESG roadmap and targets", ["Yes", "", "Yes", "", ""]],
  ["GRI or TCFD report", ["", "", "Yes", "Yes", ""]],
  ["Carbon emissions inventory", ["", "", "Yes", "Yes", "Yes"]],
  ["Board ESG training", ["", "", "Yes", "", ""]],
  ["Independent audit", ["", "", "Yes", "", "Yes"]],
  ["Ongoing advisory", ["Optional", "Optional", "Yes", "", ""]],
];

const FAQS = [
  ["How long does an engagement take?", "Strategy takes 6 to 12 weeks, a compliance review 4 to 8, a sustainability report 8 to 14."],
  ["Do you work with small businesses?", "Yes, from growing firms to FTSE listed companies, scaled to your size."],
  ["Which frameworks do you use?", "GRI, TCFD, CSRD, ISSB, SASB, UN SDGs, Science Based Targets, SECR and the UK Stewardship Code."],
  ["How do you price?", "Fixed fee projects or monthly retainers, agreed after a free discovery call."],
];

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
      <PageHead crumbs={[["Services", "/services"]]} kicker="Services" title="Diagnose. Architect. Evidence." lead="We identify your obligations, build the framework and prove it works." photo="skyline" />

      {CORE.map((s) => (
        <section key={s.id} id={s.id} className="s">
          <div className="wrap split">
            <div>
              <p className="note">{s.name}</p>
              <h2>{s.title}</h2>
              <div className="head">
                <p className="lead">{s.text}</p>
              </div>
              <Link href="/contact" className="btn">
                {s.button}
              </Link>
            </div>
            <div className="card">
              <h3>What you receive</h3>
              <ul className="list">
                {s.gets.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <ul className="list">
                <li>
                  <strong>For:</strong> {s.who}
                </li>
                <li>
                  <strong>Timeline:</strong> {s.time}
                </li>
              </ul>
            </div>
          </div>
        </section>
      ))}

      <section id="training" className="s s-deep">
        <div className="wrap">
          <div className="head">
            <h2>Training, audits and advisory</h2>
          </div>
          <div className="cards">
            {MORE.map(([title, text]) => (
              <article key={title} className="card">
                <h3>{title}</h3>
                <p>{text}</p>
                <Link href="/contact" className="more">
                  Get started
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="compare" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Compare engagements</h2>
          </div>
          <div className="table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Included</th>
                  {PLANS.map((p) => (
                    <th key={p} scope="col">
                      {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([name, cells]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {cells.map((c, i) => (
                      <td key={PLANS[i]}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="sectors" className="s">
        <div className="wrap split">
          <h2>Sectors we serve</h2>
          <ul className="tags">
            {SECTORS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="questions" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Common questions</h2>
          </div>
          <div className="faq">
            {FAQS.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Cta title="Not sure where to start" text="A free 30 minute discovery call, with no obligation." button="Book a discovery call" />
    </>
  );
}
