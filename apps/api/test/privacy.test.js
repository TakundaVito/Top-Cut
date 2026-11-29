import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { barbers } from "../src/domain.js";

test("demo visitors cannot read or cancel another visitor booking", async () => {
  const server = createApp({ mode: "demo" }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://localhost:${server.address().port}`;
  try {
    const session = await fetch(base + "/health");
    const cookie = session.headers.get("set-cookie").split(";")[0];
    assert.match(session.headers.get("cache-control"), /no-store/);
    assert.match(session.headers.get("set-cookie"), /HttpOnly/);
    const result = await fetch(base + "/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        barberId: barbers[0].id,
        service: "Skin fade",
        start: "2099-01-02T07:00:00.000Z",
      }),
    });
    assert.equal(result.status, 201);
    const booking = await result.json();
    assert.equal(
      (
        await (
          await fetch(base + "/bookings", { headers: { Cookie: cookie } })
        ).json()
      ).length,
      1,
    );
    assert.deepEqual(await (await fetch(base + "/bookings")).json(), []);
    assert.equal(
      (await fetch(base + `/bookings/${booking.id}/cancel`, { method: "POST" }))
        .status,
      404,
    );
    const tampered = cookie.slice(0, -1) + (cookie.endsWith("a") ? "b" : "a");
    assert.deepEqual(
      await (
        await fetch(base + "/bookings", { headers: { Cookie: tampered } })
      ).json(),
      [],
    );
  } finally {
    server.close();
  }
});
