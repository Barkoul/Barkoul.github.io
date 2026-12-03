/**
 * Isolated passkey-lab helpers.
 * This module has no dependency on the production app, AdminRoom, or Supabase.
 */
export function detectPasskeySupport(environment) {
  return Boolean(
    environment
    && environment.isSecureContext === true
    && environment.hasCredentialsApi === true
    && environment.hasPublicKeyCredential === true
  );
}

export function validatePasskeyOrigin(origin, rpId) {
  if (typeof origin !== "string" || typeof rpId !== "string" || !rpId.trim()) {
    return { ok: false, reason: "missing-origin-or-rp-id" };
  }

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return { ok: false, reason: "invalid-origin" };
  }

  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
    return { ok: false, reason: "https-required" };
  }

  const host = parsed.hostname.toLowerCase();
  const relyingParty = rpId.toLowerCase().replace(/^\.+|\.+$/g, "");
  if (host !== relyingParty && !host.endsWith(`.${relyingParty}`)) {
    return { ok: false, reason: "rp-id-not-parent-domain" };
  }

  return { ok: true, origin: parsed.origin, rpId: relyingParty };
}
