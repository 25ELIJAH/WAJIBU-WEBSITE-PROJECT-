import type { Metadata } from "next";
import Cta from "@/components/site/Cta";
import PageHead from "@/components/site/PageHead";

export const metadata: Metadata = {
  title: "About WAJIBU | ESG Compliance Advisers, London",
  description: "WAJIBU is a London advisory firm of regulatory lawyers and risk professionals building ESG compliance that regulated businesses can prove.",
  alternates: { canonical: "/about" },
};

const CAPABILITIES = [
  ["Regulatory legal expertise", "ESG, data governance and risk, including frameworks built inside regulated firms."],
  ["Board assurance", "Complex obligations turned into information a board can act on."],
];

const VALUES = [
  ["Responsibility", "We hold ourselves to the standards we advise."],
  ["Integrity", "Independent advice, based on evidence."],
  ["Impact", "Success is measured by your results."],
  ["Transparency", "Open method and candid dialogue."],
];

const TEAM = [
  ["Amara Osei-Bonsu", "Founder and Managing Director", "15 years in sustainability strategy for listed companies and institutional investors. MSc Environmental Governance, Oxford."],
  ["James Whitfield", "Director, ESG Compliance", "CSRD, SFDR and TCFD specialist. Led governance programmes across UK and EU financial services."],
  ["Priya Sharma", "Head of Sustainability Reporting", "GRI certified. Integrated reports for FTSE 100 companies, carbon accounting and net zero pathways."],
];

const DIFFERENCE = [
  ["Bespoke", "Built for you, never templated."],
  ["Precise", "Every CSRD, SFDR, TCFD and SECR change tracked."],
  ["Outcome focused", "Judged by what changes in your organisation."],
  ["Long term", "We stay as your obligations grow."],
];

export default function AboutPage() {
  return (
    <>
      <PageHead crumbs={[["About", "/about"]]} kicker="About WAJIBU" title="Compliance is not optional" lead="We make ESG compliance something regulated businesses can prove." photo="buckingham" />

      <section id="why" className="s">
        <div className="wrap split">
          <div>
            <h2>Why we exist</h2>
          </div>
          <div>
            <p className="lead">WAJIBU was founded by regulatory lawyers and risk professionals who built compliance frameworks inside regulated firms.</p>
            <p className="lead">No templates. We start with an honest assessment, then build the framework and the evidence.</p>
            <ul className="list">
              {CAPABILITIES.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}.</strong> {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="values" className="s s-deep">
        <div className="wrap">
          <div className="head">
            <h2>What we stand for</h2>
          </div>
          <div className="cards">
            {VALUES.map(([title, text]) => (
              <article key={title} className="card">
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="people" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Our people</h2>
          </div>
          <ul className="rows">
            {TEAM.map(([name, role, text]) => (
              <li key={name}>
                <div>
                  <h3>{name}</h3>
                  <p className="note">{role}</p>
                </div>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="different" className="s">
        <div className="wrap">
          <div className="head">
            <h2>What sets us apart</h2>
          </div>
          <div className="cards">
            {DIFFERENCE.map(([title, text]) => (
              <article key={title} className="card">
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="s">
        <div className="wrap">
          <dl className="stats">
            <div>
              <dt>95%</dt>
              <dd>Client retention</dd>
            </div>
            <div>
              <dt>150+</dt>
              <dd>Organisations supported</dd>
            </div>
            <div>
              <dt>£250M+</dt>
              <dd>In ESG aligned funds advised</dd>
            </div>
            <div>
              <dt>10+</dt>
              <dd>Years of ESG work</dd>
            </div>
          </dl>
          <div className="actions">
            <ul className="tags" aria-label="Organisations that trust WAJIBU">
              {["HSBC", "London Stock Exchange", "Schroders", "BP", "Aviva", "Barclays"].map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Cta title="Ready to start" text="Meet a senior adviser and see what your organisation needs." />
    </>
  );
}
