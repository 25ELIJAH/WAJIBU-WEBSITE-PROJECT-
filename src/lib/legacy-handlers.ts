import type { FormEvent, SyntheticEvent } from "react";
import { sendForm } from "./web3forms";

/** <img onerror="this.style.display='none'"> */
export function hideOnError(e: SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = "none";
}

/** A line under the form that says what happened; screen readers announce it. */
function formStatus(form: HTMLFormElement, text: string) {
  let note = form.nextElementSibling as HTMLElement | null;
  if (!note?.classList.contains("form-status")) {
    note = document.createElement("p");
    note.className = "form-status";
    note.setAttribute("role", "status");
    note.style.cssText = "font-size:12.5px;margin:8px 0 0;color:#E5C46A";
    form.after(note);
  }
  note.textContent = text;
}

/** Newsletter sign-up: sends the address to WAJIBU, and only shows success once it has actually gone. */
export async function newsletterSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget;
  const input = form.querySelector("input");
  const btn = form.querySelector("button");
  if (!input || !btn || btn.disabled) return;
  if (!input.value || !input.checkValidity()) {
    input.reportValidity();
    return;
  }
  btn.disabled = true;
  formStatus(form, "Sending…");
  const sent = await sendForm({ subject: "Newsletter sign-up — WAJIBU", email: input.value, page: window.location.pathname });
  btn.disabled = false;
  if (sent) input.value = "";
  formStatus(form, sent ? "Thank you. You are on the list." : "That did not send. Please email Admin1@wajibu.uk.");
}
