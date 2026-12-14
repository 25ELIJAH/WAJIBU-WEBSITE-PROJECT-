import type { Metadata } from "next";
import Cta from "@/components/site/Cta";
import PageHead from "@/components/site/PageHead";

export const metadata: Metadata = {
  title: "ESG Compliance Results and Case Studies | WAJIBU",
  description: "Outcomes from ESG compliance engagements with UK regulated businesses, from gap analysis to board attestation.",
  alternates: { canonical: "/impact" },
};

const CASES = [
  {
    sector: "Asset manager",
    title: "Consumer Duty gap assessment",
    problem: "No vulnerable customer programme and unsupported sustainability claims across three product lines.",
    result: "Board rated report in 4 weeks, with a remediation roadmap.",
    quote: "We did not know the extent of our exposure until WAJIBU showed us.",
    who: "Head of Compliance",
  },
  {
    sector: "Listed multinational",
    title: "CSRD social disclosure framework",
    problem: "EU subsidiaries in scope for ESRS S1 to S4, with over €150M in EU revenue.",
    result: "Policy approved by the board and disclosures audit ready before the deadline.",
    quote: "WAJIBU built everything we needed, on schedule.",
    who: "Group General Counsel",
  },
  {
    sector: "Financial services group",
    title: "Audit ready evidence pack",
    problem: "An FCA letter requiring documented compliance within 60 days.",
    result: "Delivered on time, with every claim substantiated and board attestation signed.",
    quote: "The FCA letter arrived on a Friday. WAJIBU had a plan on Monday.",
    who: "Chief Compliance Officer",
  },
];

const CHANGE: { title: string; client: string; rows: [string, string, string][] }[] = [
  {
    title: "ESG reporting",
    client: "Financial services firm, 320 staff",
    rows: [
      ["Disclosure", "None", "GRI and TCFD, externally reviewed"],
      ["Targets", "0 measures", "18 measures, tracked quarterly"],
      ["Investor rating", "Failing", "A rated"],
    ],
  },
  {
    title: "Carbon management",
    client: "Property developer, £400M portfolio",
    rows: [
      ["Emissions baseline", "Unknown", "Scope 1, 2 and 3 independently assured"],
      ["Carbon intensity", "Above sector", "38% below benchmark in 18 months"],
      ["Green finance", "No access", "£2.4M green loan secured"],
    ],
  },
  {
    title: "Supply chain",
    client: "Manufacturer, 150 staff",
    rows: [
      ["Supplier screening", "0%", "100% of tier 1 suppliers"],
      ["Customer contracts", "Two at risk", "All kept, one expanded"],
      ["ESG", "Seen as a burden", "Used to win tenders"],
    ],
  },
];

const HISTORY = [
  ["2014", "WAJIBU founded on Paul Street by Samuel Orie."],
  ["2016", "First £50M sustainable infrastructure fund advised."],
  ["2018", "50 active clients."],
  ["2020", "One of London’s first TCFD guides for mid sized firms, downloaded 4,000 times."],
  ["2022", "£100M in ESG aligned funds advised. Priya Sharma joins."],
  ["2024", "CSRD practice launched under James Whitfield."],
  ["2026", "150+ clients and over £250M advised."],
];

const BARS: { title: string; items: [string, number][] }[] = [
  {
    title: "Average improvement in 12 months",
    items: [
      ["Climate and emissions", 82],
      ["Governance", 76],
      ["Reporting quality", 71],
      ["Supply chain diligence", 65],
      ["Social value and inclusion", 58],
    ],
  },
  {
    title: "Clients by sector",
    items: [
      ["Financial services", 32],
      ["Property", 22],
      ["Manufacturing", 18],
      ["Other", 28],
    ],
  },
];

const VOICES = [
  ["That honesty is why we hired them. And why we are still working with them two years later.", "Priya Nair, Head of Sustainability"],
  ["When our lead investor challenged it in a due diligence call, we had the evidence to back every figure.", "Fiona Clarke, Investor Relations Director"],
  ["WAJIBU turned it around in twelve weeks and we kept every contract.", "James Okafor, Operations Director"],
];

const GOALS = [
  "3 Good health and wellbeing",
  "5 Gender equality",
  "6 Clean water and sanitation",
  "7 Affordable clean energy",
  "8 Decent work and growth",
  "10 Reduced inequalities",
  "13 Climate action",
  "14 Life below water",
  "15 Life on land",
  "16 Peace and strong institutions",
  "17 Partnerships for the goals",
];

export default function ImpactPage() {
  return (
    <>
      <PageHead crumbs={[["Impact", "/impact"]]} kicker="Impact" title="Delivered and documented" lead="Outcomes from real engagements with UK regulated businesses." photo="towerBridge" />

      <section className="s">
        <div className="wrap">
          <dl className="stats">
            <div>
              <dt>£36M+</dt>
              <dd>Enforcement penalties navigated</dd>
            </div>
            <div>
              <dt>€150M</dt>
              <dd>CSRD reporting exposure managed</dd>
            </div>
            <div>
              <dt>150+</dt>
              <dd>Regulated organisations supported</dd>
            </div>
            <div>
              <dt>95%</dt>
              <dd>Client retention over five years</dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="engagements" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Real engagements</h2>
            <p className="lead">Anonymised at client request.</p>
          </div>
          <div className="cards">
            {CASES.map((c) => (
              <article key={c.title} className="card">
                <p className="note">{c.sector}</p>
                <h3>{c.title}</h3>
                <p>{c.problem}</p>
                <ul className="list">
                  <li>{c.result}</li>
                </ul>
                <blockquote className="quote">
                  <p>{c.quote}</p>
                  <footer>{c.who}</footer>
                </blockquote>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="results" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Before and after</h2>
          </div>
          <div className="cards">
            {CHANGE.map((c) => (
              <article key={c.title} className="card">
                <h3>{c.title}</h3>
                <p className="note">{c.client}</p>
                <ul className="list">
                  {c.rows.map(([name, before, after]) => (
                    <li key={name}>
                      <strong>{name}</strong>
                      <br />
                      <span className="note">{before}</span> to {after}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="history" className="s s-deep">
        <div className="wrap">
          <div className="head">
            <h2>Since 2014</h2>
          </div>
          <ol className="rows">
            {HISTORY.map(([year, text]) => (
              <li key={year}>
                <h3>{year}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="s">
        <div className="wrap split">
          {BARS.map((b) => (
            <div key={b.title}>
              <h3>{b.title}</h3>
              <ul className="bars">
                {b.items.map(([name, value]) => (
                  <li key={name}>
                    <span>
                      {name}
                      <strong>{value}%</strong>
                    </span>
                    <i>
                      <b style={{ width: `${value}%` }} />
                    </i>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="s">
        <div className="wrap cards">
          {VOICES.map(([words, who]) => (
            <blockquote key={who} className="quote">
              <p>{words}</p>
              <footer>{who}</footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section id="goals" className="s">
        <div className="wrap split">
          <h2>UN goals our work supports</h2>
          <ul className="tags">
            {GOALS.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
      </section>

      <Cta title="What could your numbers be" text="Thirty minutes to see where you stand and what is achievable." button="Book a discovery call" />
    </>
  );
}
