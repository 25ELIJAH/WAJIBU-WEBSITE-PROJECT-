"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { sendForm } from "@/lib/web3forms";

/** Newsletter sign-up: kept in the portal database and emailed to WAJIBU. It succeeds if either one works. */
async function subscribe(email: string, page: string): Promise<boolean> {
  const [saved, sent] = await Promise.all([
    fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, page }) })
      .then((r) => r.ok)
      .catch(() => false),
    sendForm({ subject: "Newsletter sign-up: WAJIBU", email, page }),
  ]);
  return saved || sent;
}

export default function NewsletterForm({ button = "Subscribe" }: { button?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (data.get("botcheck")) return router.push("/thank-you?for=newsletter"); // only a script ticks the hidden box
    const email = String(data.get("email") ?? "");
    setState("sending");
    if (await subscribe(email, pathname)) router.push("/thank-you?for=newsletter");
    else setState("failed");
  }

  return (
    <form className="news" onSubmit={onSubmit}>
      <input type="email" name="email" placeholder="Email address" aria-label="Email address" autoComplete="email" required maxLength={200} />
      <input type="checkbox" name="botcheck" aria-label="Leave unticked" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: "none" }} />
      <button type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending" : button}
      </button>
      {state === "failed" && <p role="alert">That did not send. Please email Admin1@wajibu.uk.</p>}
    </form>
  );
}
