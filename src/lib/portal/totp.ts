import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Time-based one-time codes (RFC 6238: SHA-1, 6 digits, 30 seconds), as used by authenticator apps. */
const STEP_SECONDS = 30;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(data: Buffer) {
  let bits = 0, value = 0, out = "";
  for (const byte of data) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return bits ? out + ALPHABET[(value << (5 - bits)) & 31] : out;
}

export function base32Decode(text: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const ch of text.toUpperCase().replace(/[\s=]/g, "")) {
    const n = ALPHABET.indexOf(ch);
    if (n < 0) throw new Error("Not base32");
    value = ((value << 5) | n) & 0xfff;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export const newSecret = () => base32Encode(randomBytes(20));

export const stepAt = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS);

export function codeForStep(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * The time step a code belongs to, or null. One step either side is accepted for clock drift; steps at or before
 * `lastStep` are refused so a code cannot be used twice.
 */
export function matchStep(secret: string, code: string, lastStep = 0, now = Date.now()) {
  const given = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(given)) return null;
  const current = stepAt(now);
  for (const step of [current - 1, current, current + 1]) {
    if (step > lastStep && timingSafeEqual(Buffer.from(codeForStep(secret, step)), Buffer.from(given))) return step;
  }
  return null;
}

/** The link authenticator apps understand. */
export const otpauthUri = (secret: string, account: string) =>
  `otpauth://totp/${encodeURIComponent(`WAJIBU Portal:${account}`)}?secret=${secret}&issuer=${encodeURIComponent("WAJIBU Portal")}`;

/* One-time recovery codes: shown once, only their hashes are stored. */
export const newRecoveryCodes = (count = 8) =>
  Array.from({ length: count }, () => base32Encode(randomBytes(7)).slice(0, 10).replace(/(.{5})/, "$1-"));

export const hashRecovery = (code: string) =>
  createHash("sha256").update(code.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");

/* The shared secret has to be readable to check codes, so it is stored encrypted (AES-256-GCM). */
const keyFrom = (material: string | Uint8Array) => createHash("sha256").update("totp:").update(material).digest();

export function seal(secret: string, material: string | Uint8Array) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(material), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

/** Returns null if the stored value was sealed with a different key or has been altered. */
export function open(sealed: string, material: string | Uint8Array) {
  try {
    const [iv, tag, data] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", keyFrom(material), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
