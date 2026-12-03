import test from "node:test";
import assert from "node:assert/strict";
import { detectPasskeySupport, validatePasskeyOrigin } from "./passkey-capabilities.mjs";

test("requires HTTPS context and both browser credential APIs", () => {
  assert.equal(detectPasskeySupport({
    isSecureContext: true,
    hasCredentialsApi: true,
    hasPublicKeyCredential: true,
  }), true);
  assert.equal(detectPasskeySupport({
    isSecureContext: false,
    hasCredentialsApi: true,
    hasPublicKeyCredential: true,
  }), false);
  assert.equal(detectPasskeySupport({
    isSecureContext: true,
    hasCredentialsApi: false,
    hasPublicKeyCredential: true,
  }), false);
});

test("accepts exact RP host and subdomains over HTTPS", () => {
  assert.equal(validatePasskeyOrigin("https://example.test", "example.test").ok, true);
  assert.equal(validatePasskeyOrigin("https://login.example.test", "example.test").ok, true);
});

test("rejects unrelated hosts and insecure non-local origins", () => {
  assert.equal(validatePasskeyOrigin("https://evil-example.test", "example.test").reason, "rp-id-not-parent-domain");
  assert.equal(validatePasskeyOrigin("http://example.test", "example.test").reason, "https-required");
  assert.equal(validatePasskeyOrigin("http://localhost:4173", "localhost").ok, true);
});
