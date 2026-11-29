import { test } from "node:test";
import assert from "node:assert/strict";
import { matchOne, suggest, words } from "../src/lib/portal/matching";

const forest = { id: "a", text: "Community-led reforestation and tree nurseries across the Rift Valley.", sectorLabels: ["Environment"] };
const school = { id: "b", text: "Builds primary schools and funds teacher training in rural districts.", sectorLabels: ["Education"] };
const home = { id: "c", text: "Residential care and counselling for orphaned children.", sectorLabels: ["Orphanage", "Social Welfare"] };

test("words: lower-cased, distinct, short and filler words removed, accents stripped", () => {
  assert.deepEqual(words("The Climate, the CLIMATE and Éducation for all!").sort(), ["climate", "education"]);
});

test("matching: a theme matches even when the exact words differ", () => {
  const r = matchOne("We care about climate action", forest);
  assert.ok(r.score >= 3, `score ${r.score}`);
  assert.ok(r.because.includes("environment"));
});

test("matching: unrelated charities score zero", () => {
  assert.equal(matchOne("Climate action", school).score, 0);
});

test("suggest: best match first, zero matches are left out, limit applied", () => {
  const out = suggest("Climate action and children's education", [home, school, forest], 2);
  assert.equal(out.length, 2);
  assert.ok(out.every((s) => s.score > 0));
  const none = suggest("Cryptocurrency exchange", [home, school, forest]);
  assert.deepEqual(none, []);
});

test("suggest: ties keep the original (featured / compliance) order", () => {
  const a = { id: "x", text: "Plants trees", sectorLabels: [] };
  const b = { id: "y", text: "Plants trees", sectorLabels: [] };
  assert.deepEqual(suggest("climate", [a, b]).map((s) => s.id), ["x", "y"]);
  assert.deepEqual(suggest("climate", [b, a]).map((s) => s.id), ["y", "x"]);
});

test("matching: generic words do not create a false match", () => {
  const community = { id: "z", text: "Community-led reforestation.", sectorLabels: [] };
  assert.equal(matchOne("Food and beverage", community).score, 0);
  assert.equal(matchOne("community", { id: "w", text: "A community centre", sectorLabels: [] }).score, 1); // still a plain shared word
});

test("suggest: a company that wrote nothing gets no suggestions", () => {
  assert.deepEqual(suggest("", [forest, school]), []);
  assert.deepEqual(suggest("   the and for ", [forest]), []);
});
