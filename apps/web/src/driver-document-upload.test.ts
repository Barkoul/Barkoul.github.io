import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { uploadDriverDocumentForSession } from "./driver-document-upload";

function makeOperations(overrides: Partial<{
  getAuthenticatedUserId: () => Promise<string | null>;
  upload: () => Promise<void>;
  insertMetadata: () => Promise<string>;
  removeUploadedObject: () => Promise<void>;
}> = {}) {
  const calls: string[] = [];
  return {
    calls,
    getAuthenticatedUserId: overrides.getAuthenticatedUserId ?? (async () => {
      calls.push("auth");
      return "driver-a";
    }),
    upload: overrides.upload ?? (async () => { calls.push("upload"); }),
    insertMetadata: overrides.insertMetadata ?? (async () => {
      calls.push("insert");
      return "document-row";
    }),
    removeUploadedObject: overrides.removeUploadedObject ?? (async () => { calls.push("remove"); })
  };
}

describe("driver document upload session binding", () => {
  it("uploads and inserts metadata only for the authenticated initiating driver", async () => {
    const ops = makeOperations();
    const result = await uploadDriverDocumentForSession("driver-a", ops);
    assert.equal(result, "document-row");
    assert.deepEqual(ops.calls, ["auth", "upload", "auth", "insert"]);
  });

  it("does not upload when the initial authenticated identity differs", async () => {
    const ops = makeOperations({
      getAuthenticatedUserId: async () => {
        ops.calls.push("auth");
        return "driver-b";
      }
    });
    await assert.rejects(uploadDriverDocumentForSession("driver-a", ops), /session changed/);
    assert.deepEqual(ops.calls, ["auth"]);
  });

  it("does not insert metadata or delete another driver's object after an account switch", async () => {
    let authChecks = 0;
    const ops = makeOperations({
      getAuthenticatedUserId: async () => {
        ops.calls.push("auth");
        authChecks += 1;
        return authChecks === 1 ? "driver-a" : "driver-b";
      }
    });
    await assert.rejects(uploadDriverDocumentForSession("driver-a", ops), /session changed/);
    assert.deepEqual(ops.calls, ["auth", "upload", "auth", "auth"]);
  });

  it("removes an uploaded object if metadata insertion fails for the same driver", async () => {
    const ops = makeOperations({
      insertMetadata: async () => {
        ops.calls.push("insert");
        throw new Error("metadata insert failed");
      }
    });
    await assert.rejects(uploadDriverDocumentForSession("driver-a", ops), /metadata insert failed/);
    assert.deepEqual(ops.calls, ["auth", "upload", "auth", "insert", "auth", "remove"]);
  });

  it("preserves the original error when compensating cleanup also fails", async () => {
    const ops = makeOperations({
      insertMetadata: async () => {
        ops.calls.push("insert");
        throw new Error("metadata insert failed");
      },
      removeUploadedObject: async () => {
        ops.calls.push("remove");
        throw new Error("storage cleanup failed");
      }
    });
    await assert.rejects(uploadDriverDocumentForSession("driver-a", ops), /metadata insert failed/);
    assert.deepEqual(ops.calls, ["auth", "upload", "auth", "insert", "auth", "remove"]);
  });

  it("rejects an empty expected driver identity", async () => {
    const ops = makeOperations();
    await assert.rejects(uploadDriverDocumentForSession(" ", ops), /identity is required/);
    assert.deepEqual(ops.calls, []);
  });
});
