import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { createWebApp } from "../src/web-app.js";

test("web host keeps browser routes working but returns real 404s for missing assets", async () => {
  const directory = mkdtempSync(join(tmpdir(), "topcut-web-")) + sep;
  writeFileSync(
    directory + "index.html",
    '<!doctype html><title>Top Cut</title><div id="root"></div>',
  );
  const server = createWebApp(directory, { mode: "demo" }).listen(0);
  await new Promise((r) => server.once("listening", r));
  try {
    const root = `http://localhost:${server.address().port}`;
    const page = await fetch(root + "/appointments");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Top Cut/);
    assert.equal(page.headers.get("cache-control"), "no-cache");
    assert.match(
      page.headers.get("content-security-policy"),
      /frame-ancestors 'none'/,
    );
    for (const path of ["/assets/missing.webp", "/_expo/missing.js"]) {
      const response = await fetch(root + path);
      assert.equal(response.status, 404);
      assert.match(response.headers.get("content-type"), /application\/json/);
    }
    const health = await fetch(root + "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("cache-control"), "no-store");
  } finally {
    await new Promise((r) => server.close(r));
    unlinkSync(directory + "index.html");
    rmdirSync(directory);
  }
});
