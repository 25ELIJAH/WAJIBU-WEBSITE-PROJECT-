"use client";

import { useEffect, useRef, useState } from "react";
import DigitSphere, { type Phase } from "./DigitSphere";
type Answer = { ok: true; to: string } | { ok: false; error: string };

const GLYPHS = "0123456789ABCDEFGHJKLMNPRSTUVWXYZ";
const scramble = () => Array.from({ length: 6 }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join("");
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * Six boxes that join into one bar while the code is checked, then spell PASSED or FAILED. One real input sits on top, so
 * pasting, phone autofill and screen readers work as normal, and without JavaScript the form still posts to the action.
 * The page heading and messages come in as children and sit between the globe of digits and the boxes.
 */
export default function CodeForm({ action, errors, children }: { action: (data: FormData) => void; errors: Record<string, string>; children: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<Phase>("typing");
  const [shown, setShown] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setReady(true);
    input.current?.focus();
  }, []);

  useEffect(() => {
    if (phase !== "checking") return;
    setShown(scramble());
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setShown(scramble()), 70);
    return () => clearInterval(timer);
  }, [phase]);

  async function check(value: string) {
    if (busy.current || value.length !== 6) return;
    busy.current = true;
    setError("");
    setPhase("checking");
    let answer: Answer;
    try {
      const [response] = await Promise.all([
        fetch("/login/verify/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value }) }),
        wait(1100),
      ]);
      answer = await response.json();
    } catch {
      setError("We could not check the code. Check your connection and try again.");
      setPhase("typing");
      setCode("");
      busy.current = false;
      return;
    }

    setPhase(answer.ok ? "passed" : "failed");
    setShown(answer.ok ? "PASSED" : "FAILED");
    if (answer.ok) {
      await wait(1900);
      window.location.assign(answer.to);
      return;
    }
    await wait(1800);
    setError(errors[answer.error] ?? errors.wrong);
    setPhase("typing");
    setCode("");
    busy.current = false;
    requestAnimationFrame(() => input.current?.focus());
  }

  if (!ready)
    return (
      <>
      <DigitSphere phase="typing" />
      {children}
      <form action={action} className="pt-card pt-form">
        <div className="pt-field">
          <label htmlFor="code">Code</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required />
        </div>
        <button type="submit" className="pt-btn">Continue</button>
      </form>
      </>
    );

  const typing = phase === "typing";
  const chars = typing ? code : shown;
  return (
    <>
    <DigitSphere phase={phase} />
    {children}
    <form
      className="pt-card pt-form"
      onSubmit={(e) => {
        e.preventDefault();
        void check(code);
      }}
    >
      {error && <div className="pt-msg err" role="alert">{error}</div>}
      <div className="pt-code" data-phase={phase}>
        <label htmlFor="code">Verification code</label>
        <div className="pt-code-row">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} aria-hidden="true" className={typing && i === Math.min(code.length, 5) ? "pt-code-box at" : "pt-code-box"}>
              {chars[i] ? <b key={typing ? chars[i] : "x"}>{chars[i]}</b> : null}
            </span>
          ))}
          <input
            ref={input}
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            readOnly={!typing}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(next);
              if (next.length === 6) void check(next);
            }}
          />
        </div>
        <span className="pt-sr" role="status">
          {phase === "checking" ? "Checking your code" : phase === "passed" ? "Code accepted" : phase === "failed" ? "Code not accepted" : ""}
        </span>
      </div>
      <button type="submit" className="pt-btn" disabled={!typing || code.length !== 6}>Continue</button>
    </form>
    </>
  );
}
