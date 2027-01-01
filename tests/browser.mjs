import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const url = process.env.SITE || "http://127.0.0.1:5173";
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch(
    engine === chromium
      ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] }
      : {},
  );
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(7000);
    await page.goto(url);
    await page.locator(".slots").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
      assert.ok(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        "overflow " + width,
      );
      if (engine === chromium && [390, 1440].includes(width))
        await page.screenshot({
          path: "docs/" + (width === 390 ? "mobile" : "desktop") + ".png",
        });
    }
    await page.selectOption("#taktik select", "1");
    await page.getByText("Mode siang").click();
    await page.getByText("Putar umpan").click();
    if (engine === chromium)
      await page.locator("#taktik").screenshot({ path: "docs/taktik.png" });
    await page.getByText("Besok", { exact: false }).first().click();
    await page.locator(".slots button:enabled").first().click();
    if (!process.env.SITE) {
      await page.getByText("Pesan slot demo").click();
      await page.getByText("Pindah jam").click();
      await page.locator(".slots button:enabled").last().click();
      await page.getByText("Konfirmasi pindah").click();
      await page.getByText("Bukti", { exact: true }).click();
      await page.reload();
      await page.getByText("Pesanan saya", { exact: true }).first().click();
      await page.getByText("Batalkan", { exact: true }).click();
      await page.getByText("Ya, buka kembali slot").click();
      await page
        .locator("article small")
        .filter({ hasText: "Batal" })
        .waitFor();
    }
    assert.deepEqual(errors, []);
    process.stdout.write(engine.name() + " OK\n");
  } finally {
    await browser.close();
  }
}
