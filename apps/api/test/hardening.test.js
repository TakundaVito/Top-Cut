import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApp } from "../src/app.js";
import { barbers } from "../src/domain.js";

test("cross-site booking writes fail before creating a session or reservation", async () => {
  const server = createApp({
    mode: "demo",
    origin: "https://topcut.vitaw.co.zw",
  }).listen(0);
  await new Promise((r) => server.once("listening", r));
  try {
    const base = `http://localhost:${server.address().port}`;
    const blocked = await fetch(base + "/bookings", {
      method: "POST",
      headers: {
        Origin: "https://untrusted.example",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get("set-cookie"), null);
    const sameSite = await fetch(base + "/bookings", {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(sameSite.status, 400);
  } finally {
    server.close();
  }
});

test("booking mutations have a separate user rate limit", async () => {
  const server = createApp({ mode: "demo" }).listen(0);
  await new Promise((r) => server.once("listening", r));
  try {
    const base = `http://localhost:${server.address().port}`;
    const cookie = (await fetch(base + "/health")).headers
      .get("set-cookie")
      .split(";")[0];
    const headers = { Cookie: cookie, "Content-Type": "application/json" };
    for (let n = 0; n < 20; n++)
      await fetch(base + "/bookings", { method: "POST", headers, body: "{}" });
    assert.equal(
      (
        await fetch(base + "/bookings", {
          method: "POST",
          headers,
          body: JSON.stringify({
            barberId: barbers[0].id,
            service: "Skin fade",
            start: "2099-01-02T07:00:00.000Z",
          }),
        })
      ).status,
      429,
    );
    assert.equal((await fetch(base + "/bookings", { headers })).status, 200);
  } finally {
    server.close();
  }
});

test("dark theme text and controls meet minimum contrast ratios", () => {
  const source = readFileSync(
    new URL("../../client/src/theme.ts", import.meta.url),
    "utf8",
  );
  const colors = Object.fromEntries(
    [...source.matchAll(/(\w+):\s*"(#[a-f0-9]{6})"/g)].map((m) => [m[1], m[2]]),
  );
  const lum = (hex) => {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const contrast = (a, b) => {
    const x = lum(colors[a]),
      y = lum(colors[b]);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const [fg, bg] of [
    ["text", "background"],
    ["text", "surface"],
    ["muted", "surface"],
    ["muted", "raised"],
    ["muted", "selected"],
    ["accentInk", "accent"],
    ["noticeText", "notice"],
  ])
    assert(contrast(fg, bg) >= 4.5, `${fg}/${bg} below 4.5`);
  assert(contrast("border", "surface") >= 3, "Control borders below 3:1");
});
