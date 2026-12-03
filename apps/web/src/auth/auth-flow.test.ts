import test from "node:test";
import assert from "node:assert/strict";
import {
  authMessage,
  signInAccountWithPasskey,
  signInWithEmail,
  validateNewPassword,
} from "./auth-flow.ts";

test("password validation rejects weak values and accepts a strong value", () => {
  assert.match(validateNewPassword("short") ?? "", /12/);
  assert.equal(validateNewPassword("StrongPass123!"), null);
});

test("passkey service-disabled errors are reported distinctly", () => {
  assert.match(authMessage({ code: "passkey_disabled" }), /غير مفعّل/);
  assert.match(authMessage({ code: "webauthn_credential_not_found" }), /لا يوجد مفتاح مرور/);
});

test("email sign-in normalizes the email address", async () => {
  let received: unknown;
  const client = {
    auth: {
      signInWithPassword: async (credentials: unknown) => {
        received = credentials;
        return { data: { session: null }, error: null };
      },
    },
  };
  await signInWithEmail(client as never, "  USER@Example.COM ", "secret");
  assert.deepEqual(received, { email: "user@example.com", password: "secret" });
});

test("passkey sign-in requires a returned authenticated session", async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const originalPublicKeyCredential = Object.getOwnPropertyDescriptor(globalThis, "PublicKeyCredential");

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { isSecureContext: true, PublicKeyCredential: function PublicKeyCredential() {} },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { credentials: {} },
  });

  try {
    const user = { id: "test-user" };
    const client = {
      auth: {
        signInWithPasskey: async () => ({ data: {}, error: null }),
        getSession: async () => ({ data: { session: { user } }, error: null }),
      },
    };
    assert.equal(await signInAccountWithPasskey(client as never), user);

    const noSessionClient = {
      auth: {
        signInWithPasskey: async () => ({ data: {}, error: null }),
        getSession: async () => ({ data: { session: null }, error: null }),
      },
    };
    await assert.rejects(
      signInAccountWithPasskey(noSessionClient as never),
      /No authenticated session/,
    );
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
    else Reflect.deleteProperty(globalThis, "navigator");
    if (originalPublicKeyCredential) Object.defineProperty(globalThis, "PublicKeyCredential", originalPublicKeyCredential);
    else Reflect.deleteProperty(globalThis, "PublicKeyCredential");
  }
});
