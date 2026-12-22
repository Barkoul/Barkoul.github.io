import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { isPasswordBreached, meetsBarkoulPasswordPolicy } from "./pwned-password.ts";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("password policy requires at least eight characters", () => {
  assert.equal(meetsBarkoulPasswordPolicy("StrongPass123!"), true);
  assert.equal(meetsBarkoulPasswordPolicy("short1!A"), true);
  assert.equal(meetsBarkoulPasswordPolicy("alllowercase123!"), true);
  assert.equal(meetsBarkoulPasswordPolicy("12345678"), true);
  assert.equal(meetsBarkoulPasswordPolicy("1234567"), false);
  assert.equal(meetsBarkoulPasswordPolicy(""), false);
});

test("local-only breach screening does not send the password to a third party", async () => {
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error("Network access is not expected");
  }) as typeof fetch;

  assert.equal(await isPasswordBreached("password"), false);
  assert.equal(fetchCalled, false);
});
