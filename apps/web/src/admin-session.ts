export function isAdminSessionCurrent(
  expectedSessionVersion: number,
  currentSessionVersion: number,
  expectedAdminUserId: string | null,
  activeAdminUserId: string | null
): boolean {
  return Number.isSafeInteger(expectedSessionVersion)
    && expectedSessionVersion >= 0
    && Number.isSafeInteger(currentSessionVersion)
    && currentSessionVersion >= 0
    && expectedSessionVersion === currentSessionVersion
    && typeof expectedAdminUserId === "string"
    && expectedAdminUserId.length > 0
    && expectedAdminUserId === activeAdminUserId;
}
