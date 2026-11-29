import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertWorkspaceSession } from "./workspace-session";

describe("workspace session binding", () => {
  it("allows an operation preflight for the expected authenticated user", async () => {
    await assertWorkspaceSession("owner-a", async () => "owner-a");
  });

  it("rejects a different authenticated user", async () => {
    await assert.rejects(
      assertWorkspaceSession("owner-a", async () => "driver-b"),
      /session changed/
    );
  });

  it("fails closed when the session is absent", async () => {
    await assert.rejects(
      assertWorkspaceSession("owner-a", async () => null),
      /session changed/
    );
  });

  it("rejects a missing expected identity without querying the session", async () => {
    let queried = false;
    await assert.rejects(
      assertWorkspaceSession("  ", async () => { queried = true; return null; }),
      /identity is required/
    );
    assert.equal(queried, false);
  });

  it("preserves authentication lookup errors", async () => {
    await assert.rejects(
      assertWorkspaceSession("owner-a", async () => { throw new Error("auth unavailable"); }),
      /auth unavailable/
    );
  });
});
