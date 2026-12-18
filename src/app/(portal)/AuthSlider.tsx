"use client";

import { useCallback, useState, type ReactNode } from "react";
import AuthBrand from "./AuthBrand";

type Mode = "login" | "request";

/**
 * One card for signing in and asking for access. A green panel slides across it: on the right it offers "Request access",
 * on the left it offers "Sign in". On phones the panel becomes two tabs. The address bar follows the side that is showing.
 */
export default function AuthSlider({ initial, loginBody, requestBody }: { initial: Mode; loginBody: ReactNode; requestBody: ReactNode }) {
  const [mode, setMode] = useState<Mode>(initial);

  const go = useCallback((next: Mode) => {
    setMode(next);
    window.history.replaceState(null, "", next === "login" ? "/login" : "/request-access");
  }, []);

  const LoginTitle = mode === "login" ? "h1" : "h2";
  const RequestTitle = mode === "request" ? "h1" : "h2";

  return (
    <div className="pt-slide" data-mode={mode}>
      <div className="pt-slide-mbrand">
        <AuthBrand />
      </div>
      <div className="pt-slide-tabs" role="tablist" aria-label="Sign in or request access">
        <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => go("login")}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={mode === "request"} onClick={() => go("request")}>
          Request access
        </button>
      </div>

      <section className="pt-slide-pane pt-slide-in" aria-labelledby="slide-login-title" inert={mode !== "login"}>
        <LoginTitle id="slide-login-title" className="pt-title">
          Sign in
        </LoginTitle>
        <p className="pt-sub">Access is by invitation. WAJIBU issues each approved organisation its login.</p>
        {loginBody}
      </section>

      <section className="pt-slide-pane pt-slide-req" aria-labelledby="slide-request-title" inert={mode !== "request"}>
        <RequestTitle id="slide-request-title" className="pt-title">
          Request access
        </RequestTitle>
        <p className="pt-sub">Tell us about your organisation. WAJIBU reviews every request.</p>
        {requestBody}
      </section>

      <aside className="pt-slide-cover">
        <AuthBrand />
        <div className="pt-slide-msgs">
          <div className="pt-slide-msg to-req" inert={mode !== "login"}>
            <h2 className="pt-title">New to WAJIBU?</h2>
            <p>Tell us about your organisation and we will review your request.</p>
            <button type="button" className="pt-slide-go" onClick={() => go("request")}>
              Request access
            </button>
          </div>
          <div className="pt-slide-msg to-login" inert={mode !== "request"}>
            <h2 className="pt-title">Already approved?</h2>
            <p>Sign in with the login WAJIBU issued to you.</p>
            <button type="button" className="pt-slide-go" onClick={() => go("login")}>
              Sign in
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
