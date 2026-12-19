import { test } from "node:test";
import assert from "node:assert/strict";
import * as routes from "../src/app/api/portal/[...path]/route.ts";

function call(method, path, data) {
  const req = new Request("http://localhost/api/portal/" + path, {
    method,
    headers: { Authorization: "Bearer fixture", Cookie: "private=1" },
    body: data && JSON.stringify(data),
  });
  return routes[method](req, { params: Promise.resolve({ path: path.split("/") }) });
}

test("the relay uses the deployed student routes and does not forward cookies", async t => {
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  for (const [method, path, data] of [
    ["GET", "health"], ["GET", "config"], ["GET", "application"], ["GET", "dashboard"],
    ["POST", "application", { domain: "tech", subdomain: "web" }],
    ["GET", "rounds/1/status"], ["POST", "applications/abc/rounds/1/attempt"],
    ["POST", "applications/abc/rounds/1/respond", { question_id: "q1", response: "a" }],
    ["PUT", "applications/abc/rounds/2/respond", { question_id: "q2", response: "updated" }],
    ["GET", "applications/abc/rounds/1/result"],
  ]) {
    const res = await call(method, path, data);
    assert.equal(res.status, 200);
    const [url, init] = upstream.mock.calls.at(-1).arguments;
    assert.equal(url, "https://enrollments-2027-backend.onrender.com/" + path);
    assert.equal(init.method, method);
    assert.equal(init.headers.get("Authorization"), "Bearer fixture");
    assert.equal(init.headers.has("Cookie"), false);
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "error");
    assert.equal(init.body, data && JSON.stringify(data));
    assert.match(res.headers.get("Cache-Control"), /no-store/);
  }
});

test("invalid routes, admin actions and Round 1 edits never reach the backend", async t => {
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  for (const [method, path] of [
    ["PUT", "applications/abc/rounds/1/respond"], ["GET", "admin/users"],
    ["GET", "applications/abc/rounds/1/attempt"], ["POST", "dashboard"],
    ["DELETE", "application/../admin"], ["GET", "me/application"],
  ]) assert.equal((await call(method, path)).status, 404);
  assert.equal(upstream.mock.callCount(), 0);
});

test("withdrawal handles an empty body and duplicate attempts are never retried", async t => {
  const upstream = t.mock.method(globalThis, "fetch", async (_, init) =>
    init.method === "DELETE" ? new Response(null, { status: 204 })
      : Response.json({ detail: "attempt_already_started" }, { status: 409 }));
  assert.equal((await call("DELETE", "application/abc")).status, 204);
  const response = await call("POST", "applications/abc/rounds/1/attempt");
  assert.equal(response.status, 409);
  assert.equal((await response.json()).detail, "attempt_already_started");
  assert.equal(upstream.mock.callCount(), 2);
});

test("network errors return a usable error without exposing internals", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("internal"); });
  const res = await call("GET", "config");
  assert.equal(res.status, 502);
  assert.doesNotMatch(await res.text(), /internal/);
});
