"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendForm } from "@/lib/web3forms";

type Field = { name: string; label: string; type?: string; options?: string[]; area?: boolean; optional?: boolean };

const NAME: Field[] = [
  { name: "first_name", label: "First name" },
  { name: "last_name", label: "Last name" },
  { name: "email", label: "Email", type: "email" },
  { name: "company", label: "Organisation", optional: true },
];

const FORMS: { id: string; tab: string; subject: string; button: string; fields: Field[] }[] = [
  {
    id: "enquiry",
    tab: "Enquiry",
    subject: "General Enquiry: WAJIBU",
    button: "Send enquiry",
    fields: [
      ...NAME,
      { name: "service", label: "Area of interest", optional: true, options: ["ESG Compliance: FCA Consumer Duty", "CSRD Readiness", "Anti-Greenwashing Compliance", "Section 166 Preparation", "Board ESG Reporting", "General Advisory"] },
      { name: "message", label: "Message", area: true },
    ],
  },
  {
    id: "consultation",
    tab: "Consultation",
    subject: "Consultation Booking: WAJIBU",
    button: "Book consultation",
    fields: [
      ...NAME,
      { name: "phone", label: "Phone", type: "tel", optional: true },
      { name: "role", label: "Your role", optional: true },
      { name: "type", label: "Consultation type", options: ["Initial ESG Compliance Review (60 min)", "CSRD Readiness Assessment (90 min)", "FCA Consumer Duty Gap Analysis", "Board ESG Briefing", "Section 166 Preparation Session", "Bespoke Advisory"] },
      { name: "preferred_date", label: "Preferred date", type: "date", optional: true },
      { name: "format", label: "Format", optional: true, options: ["In person, London EC2A", "Video call (Teams or Zoom)", "No preference"] },
      { name: "context", label: "Brief context", area: true, optional: true },
    ],
  },
  {
    id: "meeting",
    tab: "Meeting",
    subject: "Meeting Request: WAJIBU",
    button: "Request meeting",
    fields: [
      ...NAME,
      { name: "meeting_type", label: "Meeting type", options: ["Video call", "Phone call", "In person at Paul Street"] },
      { name: "preferred_date", label: "Preferred date", type: "date", optional: true },
      { name: "preferred_time", label: "Preferred time", optional: true, options: ["Morning (9am to 12pm)", "Afternoon (12pm to 4pm)", "Late afternoon (4pm to 6pm)", "Flexible"] },
      { name: "note", label: "Note", area: true, optional: true },
    ],
  },
];

export default function ContactForms() {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  const form = FORMS[active];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields: Record<string, string> = { subject: form.subject };
    for (const [name, value] of new FormData(e.currentTarget).entries()) fields[name] = String(value);
    if (fields.botcheck) return router.push(`/thank-you?for=${form.id}`); // only a script ticks the hidden box
    setState("sending");
    if (await sendForm(fields)) router.push(`/thank-you?for=${form.id}`);
    else setState("failed");
  }

  return (
    <div>
      <div className="tabs" role="tablist" aria-label="How can we help">
        {FORMS.map((f, i) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => {
              setActive(i);
              setState("idle");
            }}
          >
            {f.tab}
          </button>
        ))}
      </div>
      <form key={form.id} onSubmit={onSubmit} className="form">
        {form.fields.map((f) => (
          <label key={f.name} className={f.area ? "wide" : undefined}>
            <span>
              {f.label}
              {f.optional && <em> (optional)</em>}
            </span>
            {f.options ? (
              <select name={f.name} required={!f.optional} defaultValue="">
                <option value="" disabled>
                  Select
                </option>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.area ? (
              <textarea name={f.name} rows={4} required={!f.optional} maxLength={4000} />
            ) : (
              <input name={f.name} type={f.type ?? "text"} required={!f.optional} maxLength={200} />
            )}
          </label>
        ))}
        <input type="checkbox" name="botcheck" aria-label="Leave unticked" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
        <label className="wide check">
          <input type="checkbox" name="consent" value="yes" required />
          <span>
            WAJIBU may use these details to reply, as set out in the <Link href="/privacy">Privacy Policy</Link>.
          </span>
        </label>
        <div className="wide">
          <button type="submit" className="btn" disabled={state === "sending"}>
            {state === "sending" ? "Sending" : form.button}
          </button>
          {state === "failed" && <p role="alert">That did not send. Please try again, or email Admin1@wajibu.uk.</p>}
        </div>
      </form>
    </div>
  );
}
