import assert from "node:assert/strict";
import staging from "./staging.json" with { type: "json" };

console.log("Checking", staging.url);
for (const path of ["/", "/login", "/enroll", "/api/portal/config"]) {
  try {
    const response = await fetch(new URL(path, staging.url), {
      redirect: "error",
      signal: AbortSignal.timeout(45000),
    });
    if (path === "/api/portal/config") {
      const config = await response.json();
      if (!response.ok || !config || typeof config !== "object") {
        throw Error(`HTTP ${response.status} — ${config?.detail ?? "Invalid enrollment configuration"}`);
      }
      const upstream = await fetch("https://enrollments-2027-backend.onrender.com/config", {
        redirect: "error", signal: AbortSignal.timeout(45000),
      });
      assert.equal(upstream.status, 200);
      assert.deepEqual(config, await upstream.json(), "Proxy configuration differs from staging");
    } else {
      const html = await response.text();
      if (!response.ok || !/<title>[^<]*IEEE CS VIT Enrollments/i.test(html)) {
        throw Error(`HTTP ${response.status} — expected the enrollment site`);
      }
    }
    console.log(path, response.status);
  } catch (error) {
    console.error(path, error.message);
    process.exitCode = 1;
  }
}
