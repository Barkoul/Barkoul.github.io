export const ALLOWED_OWNER_DASHBOARD_ORIGINS = new Set([
  "https://hadanizakaria08-svg.github.io",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
]);

/** Null Origin is allowed for non-browser callers; it never receives ACAO. */
export function isAllowedOwnerDashboardOrigin(origin: string | null): boolean {
  return origin === null || ALLOWED_OWNER_DASHBOARD_ORIGINS.has(origin);
}

export function ownerDashboardCorsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_OWNER_DASHBOARD_ORIGINS.has(origin)
      ? { "Access-Control-Allow-Origin": origin }
      : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
