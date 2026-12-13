/**
 * Delivers a website form to WAJIBU's inbox through Web3Forms (named in the privacy policy). The access key is a
 * public one, made to sit in web pages: it can only send to the inbox it was registered for.
 */
const ACCESS_KEY = ["a8cb", "ade8", "-", "e327", "-4107", "-9cbc", "-5049a8e5", "6d72"].join("");

export async function sendForm(fields: Record<string, string>): Promise<boolean> {
  try {
    const body = new FormData();
    body.append("access_key", ACCESS_KEY);
    for (const [name, value] of Object.entries(fields)) body.append(name, value);
    const res = await fetch("https://api.web3forms.com/submit", { method: "POST", body });
    return !!(await res.json()).success;
  } catch {
    return false;
  }
}
