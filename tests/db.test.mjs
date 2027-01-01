import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec("create role pitch_api;" + readFileSync("db/setup.sql", "utf8"));
const day = new Date(Date.now() + 32 * 3600000).toISOString().slice(0, 10);
const price =
  850000 + ([0, 6].includes(new Date(day).getUTCDay()) ? 100000 : 0);
const run = async (act, params = {}, uid = "a") =>
  (
    await db.query("select public.matchday($1,$1,$2::jsonb) as data", [
      uid,
      JSON.stringify({ act, day, ...params }),
    ])
  ).rows[0].data;
const game = { hr: 16, court: 1, players: 14, duration: 2, price };
test("Tarif, pemilik, benturan, pindah, batal", async () => {
  assert.ok((await run("book", { ...game, price: 1 })).error);
  const { id } = await run("book", game);
  assert.ok(id);
  assert.ok((await run("cancel", { id }, "b")).error);
  assert.ok((await run("book", game, "b")).error);
  assert.equal((await run("list", {}, "b")).mine.length, 0);
  assert.ok(
    (await run("book", { ...game, hr: 18, price: price + 150000 }, "b")).id,
  );
  assert.ok(
    (await run("move", { ...game, hr: 17, price: price + 150000, id })).error,
  );
  assert.equal((await run("list")).slots.length, 4);
  assert.equal(
    (await run("move", { ...game, hr: 14, price: price - 150000, id })).mine[0]
      .hr,
    14,
  );
  assert.equal((await run("cancel", { id })).slots.length, 2);
});
test("Kode sekali pakai, blokir, CMS dan logout", async () => {
  assert.ok((await run("block", game, "c")).error);
  const code = (
    await db.query("insert into pitch.invites default values returning code")
  ).rows[0].code;
  assert.ok((await run("login", { code }, "c")).admin);
  assert.ok((await run("login", { code }, "d")).error);
  assert.equal((await run("block", game, "c")).desk.length, 3);
  assert.equal(
    (await run("edit", { court: 1, hr: 410000, note: "Loker" }, "c")).fields[0]
      .base,
    410000,
  );
  assert.equal((await run("logout", {}, "c")).desk, null);
});
test.after(() => db.close());
