import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ArticleCards from "@/components/site/ArticleCards";
import Cta from "@/components/site/Cta";
import Hero from "@/components/site/Hero";
import { PHOTOS } from "@/components/site/photos";

export const metadata: Metadata = {
  title: "ESG Compliance Consultancy in London | WAJIBU",
  description: "ESG compliance advisers in London. We map your FCA, CSRD and Modern Slavery Act duties, build the framework and evidence it for your board.",
  alternates: { canonical: "/" },
};

const SERVICES = [
  { id: "diagnose", photo: "westminster" as const, title: "Diagnose", text: "We map your FCA and CSRD exposure and rate each gap for your board." },
  { id: "architect", photo: "stPauls" as const, title: "Architect", text: "We build the policies, controls and disclosures that survive scrutiny." },
  { id: "evidence", photo: "towerBridge" as const, title: "Evidence", text: "We produce the board papers and audit trail that regulators accept." },
];

const STEPS = [
  ["Obligation mapping", "Every duty that applies to you."],
  ["Exposure review", "Where current practice falls short."],
  ["Framework design", "Governance, policies and controls."],
  ["Policy writing", "Rules your teams can follow."],
  ["Evidence", "Records that regulators and investors accept."],
  ["Readiness", "Kept current as the rules change."],
];

const VOICES = [
  ["It stopped being the compliance team’s problem and started being something the whole board took seriously.", "CEO, London asset manager"],
  ["We left with a framework, a team that understood it, and a report we were genuinely proud of.", "CFO, UK property developer"],
  ["WAJIBU was the only one that told us what the job actually involved.", "Head of Sustainability, private equity backed firm"],
];

export default function HomePage() {
  // Checked when the site is built, so the film is only requested once it has been added.
  const film = existsSync(path.join(process.cwd(), "public/videos/london.mp4"));
  return (
    <>
      <Hero film={film}>
        <p className="kicker">ESG compliance, London</p>
        <h1>Your ESG. Evidenced.</h1>
        <p className="lead">Regulation is live and enforcement has started. We build compliance that holds up.</p>
        <div className="actions">
          <Link href="/services" className="more">
            Our services
          </Link>
        </div>
      </Hero>

      <section id="engagements" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Three engagements, one outcome</h2>
            <p className="lead">Compliance that holds when the regulator looks.</p>
          </div>
          <div className="cards">
            {SERVICES.map((s) => (
              <article key={s.id} className="card pic">
                <span className="pic-frame">
                  <Image src={PHOTOS[s.photo].src} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" />
                </span>
                <div className="pic-body">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <Link href={`/services#${s.id}`} className="more">
                    Read more
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="s s-deep">
        <div className="wrap">
          <dl className="stats">
            <div>
              <dt>£36M+</dt>
              <dd>Enforcement penalties navigated</dd>
            </div>
            <div>
              <dt>€150M</dt>
              <dd>CSRD exposure managed</dd>
            </div>
            <div>
              <dt>150+</dt>
              <dd>Organisations supported</dd>
            </div>
            <div>
              <dt>95%</dt>
              <dd>Client retention</dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="approach" className="s">
        <div className="wrap split">
          <div className="photo">
            <Image src={PHOTOS.skyline.src} alt="The City of London" fill sizes="(max-width: 900px) 100vw, 50vw" />
          </div>
          <div>
            <h2>We have sat on both sides of the review</h2>
            <p className="lead">WAJIBU was founded by regulatory lawyers and risk professionals. We know what the FCA looks for and where firms fall short.</p>
            <p className="actions">
              <Link href="/about" className="more">
                About us
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="s">
        <div className="wrap">
          <div className="head">
            <h2>From obligation to evidence</h2>
          </div>
          <ol className="rows">
            {STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="s">
        <div className="wrap">
          <div className="head">
            <h2>The frameworks we work in</h2>
            <p className="lead">One programme of work, mapped to the standards your board, lenders and regulator ask about.</p>
          </div>
          <ul className="tags">
            {["FCA Consumer Duty", "Anti-Greenwashing Rule", "Modern Slavery Act", "CSRD", "ISSB", "TCFD", "GRI", "SASB", "SECR", "Science Based Targets", "UK Stewardship Code", "UN SDGs"].map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="articles" className="s">
        <div className="wrap">
          <div className="head">
            <h2>Articles</h2>
            <p className="lead">Short reads on the rules that reach your board.</p>
          </div>
          <ArticleCards limit={3} />
          <p className="actions">
            <Link href="/insights#articles" className="more">
              All articles
            </Link>
          </p>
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

      <section id="portal" className="s">
        <div className="wrap split">
          <div>
            <h2>The WAJIBU portal</h2>
            <p className="lead">A private space where companies find charities that fit their values, and charities are seen.</p>
            <div className="actions">
              <Link href="/login" className="btn">
                Portal login
              </Link>
              <Link href="/request-access" className="more">
                Request access
              </Link>
            </div>
          </div>
          <ul className="list">
            <li>Browse a directory of reviewed charities</li>
            <li>Shortlist and compare side by side</li>
            <li>Ask WAJIBU to make the introduction</li>
          </ul>
        </div>
      </section>

      <Cta title="Find out where you stand" text="Thirty minutes with a senior adviser. Confidential." />
    </>
  );
}
