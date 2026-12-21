import { test } from "node:test";
import assert from "node:assert/strict";
import * as routes from "../src/app/api/portal/[...path]/route.ts";

const API_URL = "https://portal.example.test";

function useApiUrl(t, value = API_URL) {
  const previous = process.env.PORTAL_API_URL;
  if (value === null) delete process.env.PORTAL_API_URL;
  else process.env.PORTAL_API_URL = value;
  t.after(() => {
    if (previous === undefined) delete process.env.PORTAL_API_URL;
    else process.env.PORTAL_API_URL = previous;
  });
}

function call(method, path, data) {
  const req = new Request("http://localhost/api/portal/" + path, {
    method,
    headers: { Authorization: "Bearer fixture", Cookie: "private=1" },
    body: data && JSON.stringify(data),
  });
  return routes[method](req, { params: Promise.resolve({ path: path.split("/") }) });
}

test("the relay uses the deployed student routes and does not forward cookies", async t => {
  useApiUrl(t);
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  for (const [method, path, data] of [
    ["GET", "health"], ["GET", "config"], ["GET", "applications"], ["GET", "dashboard"],
    ["POST", "applications", { domain: "tech", subdomain: "web" }],
    ["GET", "rounds/1/status"], ["POST", "applications/abc/rounds/1/attempt"],
    ["POST", "applications/abc/rounds/1/respond", { question_id: "q1", response: "a" }],
    ["PUT", "applications/abc/rounds/2/respond", { question_id: "q2", response: "updated" }],
    ["GET", "applications/abc/rounds/2/responses"],
    ["GET", "applications/abc/rounds/1/result"],
  ]) {
    const res = await call(method, path, data);
    assert.equal(res.status, 200);
    const [url, init] = upstream.mock.calls.at(-1).arguments;
    assert.equal(url, API_URL + "/" + path);
    assert.equal(init.method, method);
    assert.equal(init.headers.get("Authorization"), "Bearer fixture");
    assert.equal(init.headers.has("Cookie"), false);
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "error");
    assert.equal(init.body, data && JSON.stringify(data));
    assert.match(res.headers.get("Cache-Control"), /no-store/);
  }
});

test("invalid routes, legacy singular routes, admin actions and Round 1 edits never reach the backend", async t => {
  useApiUrl(t);
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  for (const [method, path] of [
    ["GET", "application"], ["POST", "application"], ["DELETE", "application/abc"],
    ["GET", "applications/abc/rounds/1/responses"],
    ["PUT", "applications/abc/rounds/1/respond"], ["GET", "admin/users"],
    ["GET", "applications/abc/rounds/1/attempt"], ["POST", "dashboard"],
    ["DELETE", "applications/../admin"], ["GET", "me/application"],
  ]) assert.equal((await call(method, path)).status, 404);
  assert.equal(upstream.mock.callCount(), 0);
});

test("withdrawal handles an empty body and duplicate attempts are never retried", async t => {
  useApiUrl(t);
  const upstream = t.mock.method(globalThis, "fetch", async (_, init) =>
    init.method === "DELETE" ? new Response(null, { status: 204 })
      : Response.json({ detail: "attempt_already_started" }, { status: 409 }));
  assert.equal((await call("DELETE", "applications/abc")).status, 204);
  const response = await call("POST", "applications/abc/rounds/1/attempt");
  assert.equal(response.status, 409);
  assert.equal((await response.json()).detail, "attempt_already_started");
  assert.equal(upstream.mock.callCount(), 2);
});

test("missing PORTAL_API_URL fails closed and trailing slashes are normalized", async t => {
  useApiUrl(t, null);
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  for (const value of [null, "", "   ", "not a url", "ftp://portal.example.test"]) {
    if (value === null) delete process.env.PORTAL_API_URL;
    else process.env.PORTAL_API_URL = value;
    assert.equal((await call("GET", "config")).status, 502);
  }
  assert.equal(upstream.mock.callCount(), 0);

  process.env.PORTAL_API_URL = API_URL + "///";
  assert.equal((await call("GET", "config")).status, 200);
  assert.equal(upstream.mock.calls.at(-1).arguments[0], API_URL + "/config");
});

test("a missing route is returned as is and never retried on another path", async t => {
  useApiUrl(t);
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: "Not Found" }, { status: 404 }));
  assert.equal((await call("GET", "applications")).status, 404);
  assert.equal((await call("DELETE", "applications/abc")).status, 404);
  assert.equal(upstream.mock.callCount(), 2);
});

test("network errors return a usable error without exposing internals", async t => {
  useApiUrl(t);
  t.mock.method(globalThis, "fetch", async () => { throw new Error("internal"); });
  const res = await call("GET", "config");
  assert.equal(res.status, 502);
  assert.doesNotMatch(await res.text(), /internal/);
});

function setRelaySecret(t, value) {
  const previous = process.env.PORTAL_RELAY_SECRET;
  if (value === null) delete process.env.PORTAL_RELAY_SECRET;
  else process.env.PORTAL_RELAY_SECRET = value;
  t.after(() => {
    if (previous === undefined) delete process.env.PORTAL_RELAY_SECRET;
    else process.env.PORTAL_RELAY_SECRET = previous;
  });
}

function callWith(headers, method = "GET", path = "config") {
  const req = new Request("http://localhost/api/portal/" + path, {
    method, headers: { Authorization: "Bearer fixture", ...headers },
  });
  return routes[method](req, { params: Promise.resolve({ path: path.split("/") }) });
}

test("with a relay secret, the secret and the student's IP go upstream", async t => {
  useApiUrl(t);
  setRelaySecret(t, "  relay-fixture  ");
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  await callWith({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" });
  let sent = upstream.mock.calls.at(-1).arguments[1].headers;
  assert.equal(sent.get("X-Relay-Secret"), "relay-fixture");
  assert.equal(sent.get("X-Client-IP"), "203.0.113.7");

  await callWith({ "x-forwarded-for": " 2001:db8::1 , 10.0.0.1" });
  sent = upstream.mock.calls.at(-1).arguments[1].headers;
  assert.equal(sent.get("X-Client-IP"), "2001:db8::1");
});

test("an invalid or missing student IP is omitted but the secret is still sent", async t => {
  useApiUrl(t);
  setRelaySecret(t, "relay-fixture");
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  for (const headers of [{}, { "x-real-ip": "not-an-ip" }, { "x-forwarded-for": "evil, 203.0.113.7" }]) {
    await callWith(headers);
    const sent = upstream.mock.calls.at(-1).arguments[1].headers;
    assert.equal(sent.get("X-Relay-Secret"), "relay-fixture");
    assert.equal(sent.has("X-Client-IP"), false);
  }
});

test("without a relay secret nothing extra is sent, and client copies are never forwarded", async t => {
  useApiUrl(t);
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  const spoofed = {
    "x-relay-secret": "forged", "x-client-ip": "192.0.2.9", "x-forwarded-for": "192.0.2.9", "x-real-ip": "192.0.2.9",
  };
  for (const secret of [null, "", "   "]) {
    setRelaySecret(t, secret);
    await callWith(spoofed);
    const sent = upstream.mock.calls.at(-1).arguments[1].headers;
    for (const name of ["X-Relay-Secret", "X-Client-IP", "X-Forwarded-For", "X-Real-IP"]) assert.equal(sent.has(name), false);
  }

  setRelaySecret(t, "relay-fixture");
  await callWith({ "x-relay-secret": "forged", "x-client-ip": "192.0.2.9" });
  const sent = upstream.mock.calls.at(-1).arguments[1].headers;
  assert.equal(sent.get("X-Relay-Secret"), "relay-fixture");
  assert.equal(sent.has("X-Client-IP"), false);
  assert.equal(sent.has("X-Forwarded-For"), false);
});

test("rate limiting passes through with its Retry-After header", async t => {
  useApiUrl(t);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: "rate_limited" }, { status: 429, headers: { "Retry-After": "17" } }));
  const res = await callWith({});
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "17");
  assert.equal((await res.json()).detail, "rate_limited");
});
