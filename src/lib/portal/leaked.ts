import { createHash } from "node:crypto";

/**
 * True when the password appears in Have I Been Pwned's list of passwords from known data leaks. Only the first five
 * characters of its SHA-1 fingerprint leave the server, never the password. If the service cannot be reached the
 * answer is false, so an outage never stops someone choosing a password.
 */
export async function passwordLeaked(pw: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const hash = createHash("sha1").update(pw).digest("hex").toUpperCase();
  try {
    const res = await fetchImpl(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const rest = hash.slice(5);
    return (await res.text()).split("\n").some((line) => {
      const [suffix, count] = line.trim().split(":");
      return suffix === rest && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
