"use client";

import { useState } from "react";

export default function PasswordField() {
  const [shown, setShown] = useState(false);
  return (
    <div className="pt-field">
      <label htmlFor="password">Password</label>
      <div className="pt-reveal">
        <input id="password" name="password" type={shown ? "text" : "password"} autoComplete="current-password" placeholder="Password" required />
        <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-controls="password">
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
