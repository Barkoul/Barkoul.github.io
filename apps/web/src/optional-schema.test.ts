import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isMissingCommissionChargesTable } from "./optional-schema";

describe("optional commission table compatibility", () => {
  it("recognizes a missing table in the PostgREST schema cache", () => {
    assert.equal(isMissingCommissionChargesTable({
      code: "PGRST205",
      message: "Could not find the table 'public.commission_charges' in the schema cache"
    }), true);
  });

  it("recognizes a missing PostgreSQL relation for the same table", () => {
    assert.equal(isMissingCommissionChargesTable({
      code: "42P01",
      message: 'relation "public.commission_charges" does not exist'
    }), true);
  });

  it("does not hide permission or unrelated database errors", () => {
    assert.equal(isMissingCommissionChargesTable({
      code: "42501",
      message: "permission denied for table commission_charges"
    }), false);
    assert.equal(isMissingCommissionChargesTable({
      code: "PGRST205",
      message: "Could not find the table 'public.driver_documents' in the schema cache"
    }), false);
    assert.equal(isMissingCommissionChargesTable(null), false);
  });
});
