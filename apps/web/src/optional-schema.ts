type DatabaseErrorLike = {
  code?: unknown;
  message?: unknown;
  details?: unknown;
};

export function isMissingCommissionChargesTable(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  const candidate = error as DatabaseErrorLike;
  const code = typeof candidate.code === "string" ? candidate.code : "";
  const description = [candidate.message, candidate.details]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();

  return description.includes("commission_charges")
    && (code === "PGRST205" || code === "42P01");
}
