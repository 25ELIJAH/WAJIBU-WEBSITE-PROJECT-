/** One look for every email WAJIBU sends: a green header, plain paragraphs, one gold button, a quiet footer. */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type EmailParts = {
  heading: string;
  /** A one-time code, shown large in a box. */
  code?: string;
  paragraphs: string[];
  cta?: { label: string; href: string };
  /** A small print line, for example why the reader got the email. */
  note?: string;
  /** Adds an unsubscribe link in the footer (newsletters). */
  unsubscribe?: string;
};

export function renderEmail({ heading, paragraphs, code, cta, note, unsubscribe }: EmailParts): { html: string; text: string } {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#1A2521;">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const codeBox = code
    ? `<p style="margin:8px 0 22px;"><span style="display:inline-block;background:#F8F5F0;border:1px solid #D4A017;border-radius:14px;padding:16px 26px;font-family:'Courier New',monospace;font-size:34px;letter-spacing:10px;color:#072B1E;font-weight:700;">${esc(code)}</span></p>`
    : "";
  const button = cta
    ? `<p style="margin:26px 0 8px;"><a href="${esc(cta.href)}" style="display:inline-block;background:#D4A017;color:#072B1E;font-weight:600;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:999px;">${esc(cta.label)}</a></p>`
    : "";
  const small = [note ? esc(note) : "", unsubscribe ? `<a href="${esc(unsubscribe)}" style="color:#5E6964;">Unsubscribe</a>` : ""].filter(Boolean).join("<br>");
  const html =
    `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F8F5F0;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F5F0;padding:28px 12px;"><tr><td align="center">` +
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Georgia,'Times New Roman',serif;">` +
    `<tr><td style="background:#072B1E;padding:22px 32px;border-bottom:3px solid #D4A017;"><span style="font-size:22px;letter-spacing:5px;color:#E5C46A;">WAJIBU</span><br><span style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:3px;color:#ffffff;">ESG ADVISORY, LONDON</span></td></tr>` +
    `<tr><td style="padding:34px 32px 18px;font-family:Arial,Helvetica,sans-serif;"><h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.2;color:#0A3D2A;">${esc(heading)}</h1>${body}${codeBox}${button}</td></tr>` +
    `<tr><td style="padding:18px 32px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#5E6964;border-top:1px solid #ece8e0;">WAJIBU Ltd, 66 Paul Street, London EC2A 4NA${small ? "<br>" + small : ""}</td></tr>` +
    `</table></td></tr></table></body></html>`;
  const text = [heading, "", ...paragraphs.flatMap((p) => [p, ""]), code ? `Your code: ${code}\n` : "", cta ? `${cta.label}: ${cta.href}\n` : "", note ?? "", unsubscribe ? `Unsubscribe: ${unsubscribe}` : "", "WAJIBU"]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n")
    .trim();
  return { html, text };
}
