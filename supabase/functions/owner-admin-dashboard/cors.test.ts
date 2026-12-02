import assert from "node:assert/strict";
import test from "node:test";
import {
  ALLOWED_OWNER_DASHBOARD_ORIGINS,
  isAllowedOwnerDashboardOrigin,
  ownerDashboardCorsHeaders,
} from "./cors.ts";

test("allows only the explicitly configured web and Capacitor origins", () => {
  assert.deepEqual([...ALLOWED_OWNER_DASHBOARD_ORIGINS], [
    "https://hadanizakaria08-svg.github.io",
    "capacitor://localhost",
    "http://localhost",
    "https://localhost",
  ]);
  for (const origin of ALLOWED_OWNER_DASHBOARD_ORIGINS) {
    assert.equal(isAllowedOwnerDashboardOrigin(origin), true);
    assert.equal(ownerDashboardCorsHeaders(origin)["Access-Control-Allow-Origin"], origin);
  }
});

test("rejects lookalike, untrusted, and null-like browser origins", () => {
  for (const origin of [
    "https://hadanizakaria08-svg.github.io.evil.example",
    "https://evil.example",
    "http://localhost.evil.example",
    "null",
  ]) {
    assert.equal(isAllowedOwnerDashboardOrigin(origin), false);
    assert.equal(ownerDashboardCorsHeaders(origin)["Access-Control-Allow-Origin"], undefined);
  }
});

test("does not emit wildcard CORS and varies cached responses by Origin", () => {
  const headers = ownerDashboardCorsHeaders("https://hadanizakaria08-svg.github.io");
  assert.notEqual(headers["Access-Control-Allow-Origin"], "*");
  assert.equal(headers.Vary, "Origin");
  assert.equal(headers["Access-Control-Allow-Methods"], "POST, OPTIONS");
  assert.match(headers["Access-Control-Allow-Headers"], /authorization/);
});

test("allows origin-less server requests without granting browser access", () => {
  assert.equal(isAllowedOwnerDashboardOrigin(null), true);
  assert.equal(ownerDashboardCorsHeaders(null)["Access-Control-Allow-Origin"], undefined);
});
