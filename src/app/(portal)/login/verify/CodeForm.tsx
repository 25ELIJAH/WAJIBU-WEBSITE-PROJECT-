"use client";

import { useEffect, useRef, useState } from "react";
import DigitSphere, { type Phase } from "./DigitSphere";
type Answer = { ok: true; to: string } | { ok: false; error: string };

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * The globe, heading and six code boxes. While the code is checked a light runs round each box; on the right code the
 * boxes fan into a single green box with a tick. One real input sits on top, so pasting, phone autofill and screen
 * readers work as normal, and without JavaScript the form still posts to the action.
 */
export default function CodeForm({
  action,
  errors,
  sentTo,
  children,
}: {
  action: (data: FormData) => void;
  errors: Record<string, string>;
  sentTo: string;
  children: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<Phase>("typing");
  const [error, setError] = useState("");

  useEffect(() => {
    setReady(true);
    input.current?.focus();
  }, []);

  async function check(value: string) {
    if (busy.current || value.length !== 6) return;
    busy.current = true;
    setError("");
    setPhase("checking");
    let answer: Answer;
    try {
      const [response] = await Promise.all([
        fetch("/login/verify/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value }) }),
        wait(1400),
      ]);
      answer = await response.json();
    } catch {
      setError("We could not check the code. Check your connection and try again.");
      setPhase("typing");
      setCode("");
      busy.current = false;
      return;
    }

    if (answer.ok) {
      setPhase("passed");
      await wait(2800);
      window.location.assign(answer.to);
      return;
    }
    setPhase("failed");
    setError(!answer.error || answer.error === "wrong" ? "Incorrect code. Please try again." : (errors[answer.error] ?? errors.wrong));
    await wait(1900);
    setPhase("typing");
    setCode("");
    busy.current = false;
    requestAnimationFrame(() => input.current?.focus());
  }

  const passed = phase === "passed";
  return (
    <>
      <DigitSphere phase={phase} />
      <h1 className="otp-title" key={passed ? "yes" : "no"}>{passed ? "You’re verified" : "Enter the code"}</h1>
      <p className="otp-sub" key={passed ? "yes-sub" : "no-sub"}>{passed ? "Your email has been confirmed." : `Enter the 6-digit code sent to ${sentTo}`}</p>
      {children}
      {!ready ? (
        <form action={action} className="otp-plain">
          <label htmlFor="code">Code</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required />
          <button type="submit">Continue</button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void check(code);
          }}
        >
          <div className="otp-code" data-phase={phase}>
            <label htmlFor="code" className="pt-sr">Verification code</label>
            <div className="otp-row">
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={phase === "typing" && i === Math.min(code.length, 5) ? "otp-box at" : "otp-box"}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  {code[i] ? <b key={code[i]}>{code[i]}</b> : null}
                </span>
              ))}
              <span className="otp-done" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M6.5 12.5 l3.6 3.6 l7.4 -8" pathLength={1} /></svg>
              </span>
              <input
                ref={input}
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                readOnly={phase !== "typing"}
                onChange={(e) => {
                  setError("");
                  const next = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(next);
                  if (next.length === 6) void check(next);
                }}
              />
            </div>
          </div>
          <div className="otp-status" role="status">
            {phase === "checking" && <span className="otp-wait">Verifying...</span>}
            {passed && <span className="otp-pill">Verified</span>}
            {phase !== "checking" && !passed && error && <span className="otp-bad">{error}</span>}
          </div>
        </form>
      )}
    </>
  );
}
