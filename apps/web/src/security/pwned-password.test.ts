import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { isPasswordBreached, meetsBarkoulPasswordPolicy } from "./pwned-password.ts";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("password policy requires length and mixed character classes", () => {
  assert.equal(meetsBarkoulPasswordPolicy("StrongPass123!"), true);
  assert.equal(meetsBarkoulPasswordPolicy("short1!A"), false);
  assert.equal(meetsBarkoulPasswordPolicy("alllowercase123!"), false);
  assert.equal(meetsBarkoulPasswordPolicy("ALLUPPERCASE123!"), false);
  assert.equal(meetsBarkoulPasswordPolicy("NoDigitsHere!!"), false);
  assert.equal(meetsBarkoulPasswordPolicy("NoSymbol12345"), false);
});

test("HIBP lookup sends only the five-character hash prefix and detects a breach", async () => {
  let requestedUrl = "";
  let requestInit: RequestInit = {};
  globalThis.fetch = (async (input, init) => {
    requestedUrl = String(input);
    requestInit = init ?? {};
    return new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:3", { status: 200 });
  }) as typeof fetch;

  assert.equal(await isPasswordBreached("password"), true);
  assert.equal(requestedUrl, "https://api.pwnedpasswords.com/range/5BAA6");
  assert.equal(requestedUrl.includes("1E4C9B93F3F0682250B6CF8331B7EE68FD8"), false);
  assert.equal(requestInit.credentials, "omit");
  assert.equal(requestInit.cache, "no-store");
  assert.equal(requestInit.referrerPolicy, "no-referrer");
  assert.equal(new Headers(requestInit.headers).get("Add-Padding"), "true");
});

test("HIBP lookup does not flag a suffix with a zero occurrence count", async () => {
  globalThis.fetch = (async () => new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:0", { status: 200 })) as typeof fetch;
  assert.equal(await isPasswordBreached("password"), false);
});

test("HIBP lookup rejects when the screening service is unavailable", async () => {
  globalThis.fetch = (async () => new Response("unavailable", { status: 503 })) as typeof fetch;
  await assert.rejects(() => isPasswordBreached("password"), /تعذر الوصول/);
});

test("HIBP lookup propagates network errors so signup can fail closed", async () => {
  globalThis.fetch = (async () => { throw new TypeError("offline"); }) as typeof fetch;
  await assert.rejects(() => isPasswordBreached("password"), /offline/);
});
