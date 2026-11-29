import { test } from "node:test";
import assert from "node:assert/strict";
import { sendWithRetry } from "../src/lib/portal/mail";

const payload = { from: "WAJIBU <no-reply@wajibu.uk>", to: ["a@example.com"], subject: "Hi", text: "Body" };
const reply = (status: number) => async () => new Response(null, { status });

function sequence(...steps: (number | "network")[]) {
  let calls = 0;
  const impl = (async () => {
    const step = steps[Math.min(calls++, steps.length - 1)];
    if (step === "network") throw new Error("offline");
    return new Response(null, { status: step });
  }) as typeof fetch;
  return { impl, calls: () => calls };
}

test("mail: a successful send is not retried", async () => {
  const s = sequence(200);
  assert.deepEqual(await sendWithRetry("k", payload, s.impl, 0), { ok: true, status: 200 });
  assert.equal(s.calls(), 1);
});

test("mail: a server error or network failure is retried once and can recover", async () => {
  const a = sequence(503, 200);
  assert.equal((await sendWithRetry("k", payload, a.impl, 0)).ok, true);
  assert.equal(a.calls(), 2);
  const b = sequence("network", 200);
  assert.equal((await sendWithRetry("k", payload, b.impl, 0)).ok, true);
  assert.equal(b.calls(), 2);
});

test("mail: gives up after two attempts", async () => {
  const s = sequence(500, 500, 200);
  assert.deepEqual(await sendWithRetry("k", payload, s.impl, 0), { ok: false, status: 500 });
  assert.equal(s.calls(), 2);
});

test("mail: permanent failures (bad key, unverified domain) are not retried", async () => {
  for (const status of [401, 403, 422]) {
    const s = sequence(status, 200);
    assert.deepEqual(await sendWithRetry("k", payload, s.impl, 0), { ok: false, status });
    assert.equal(s.calls(), 1);
  }
});

test("mail: rate limiting (429) is retried", async () => {
  const s = sequence(429, 200);
  assert.equal((await sendWithRetry("k", payload, s.impl, 0)).ok, true);
  assert.equal(s.calls(), 2);
});

test("mail: the API key is sent as a bearer token and the body is JSON", async () => {
  let seen: RequestInit | undefined;
  const impl = (async (_u: unknown, init?: RequestInit) => {
    seen = init;
    return reply(200)();
  }) as typeof fetch;
  await sendWithRetry("secret-key", payload, impl, 0);
  assert.equal((seen!.headers as Record<string, string>).Authorization, "Bearer secret-key");
  assert.equal(JSON.parse(String(seen!.body)).subject, "Hi");
});
