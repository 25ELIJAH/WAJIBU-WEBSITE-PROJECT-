import { test } from "node:test";
import assert from "node:assert/strict";
import { crc32, makeZip } from "../src/lib/portal/zip";

test("crc32: the standard check value", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

/** Reads the archive back the way an unzip tool does: end record -> central directory -> entries. */
function readZip(zip: Uint8Array) {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocd = zip.length - 22;
  assert.equal(v.getUint32(eocd, true), 0x06054b50);
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const out: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    const crc = v.getUint32(p + 16, true);
    const size = v.getUint32(p + 24, true);
    const nameLen = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nameLen));
    assert.equal(v.getUint32(local, true), 0x04034b50);
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const data = zip.subarray(start, start + size);
    assert.equal(crc32(data), crc, `crc of ${name}`);
    out[name] = new TextDecoder().decode(data);
    p += 46 + nameLen;
  }
  return out;
}

test("zip: files survive a round trip, including accents and empty files", () => {
  const files = [
    { name: "organisations.csv", content: "name,country\r\nCafé de la Paix,Côte d'Ivoire\r\n" },
    { name: "empty.csv", content: "" },
    { name: "README.txt", content: "x".repeat(5000) },
  ];
  const back = readZip(makeZip(files));
  assert.deepEqual(Object.keys(back), ["organisations.csv", "empty.csv", "README.txt"]);
  assert.equal(back["organisations.csv"], files[0].content);
  assert.equal(back["empty.csv"], "");
  assert.equal(back["README.txt"].length, 5000);
});
