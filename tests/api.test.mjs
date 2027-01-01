import test from "node:test";
import assert from "node:assert/strict";
import play from "../api/play.ts";
const headers = {
  origin: "https://localhost",
  host: "localhost",
  "content-length": "24",
  "content-type": "application/json",
  "sec-fetch-site": "same-origin",
};
for (const [reason, method, changes, body, status] of [
  ["metode", "GET", {}, {}, 403],
  ["asal", "POST", { origin: "https://example.org" }, {}, 403],
  ["lintas situs", "POST", { "sec-fetch-site": "cross-site" }, {}, 403],
  ["tipe konten", "POST", { "content-type": "text/plain" }, {}, 403],
  ["ukuran", "POST", { "content-length": "2049" }, {}, 413],
  ["atribut asing", "POST", {}, { admin: true }, 400],
  ["tipe objek bertingkat", "POST", {}, { day: { value: 1 } }, 400],
]) {
  test("Tolak " + reason, async () => {
    const out = {
      setHeader(key, value) {
        this[key] = value;
      },
      end(text) {
        this.error = JSON.parse(text).error;
      },
    };
    await play({ headers: { ...headers, ...changes }, method, body }, out);
    assert.equal(out.statusCode, status);
    assert.ok(out.error);
    assert.equal(out["Cache-Control"], "private, no-store");
  });
}
