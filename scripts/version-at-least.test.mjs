import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { versionAtLeast } from "./version-at-least.mjs";

describe("strict dependency version comparison", () => {
  it("accepts equal and newer stable three-part versions", () => {
    assert.equal(versionAtLeast("7.1.2", "7.1.2"), true);
    assert.equal(versionAtLeast("7.1.3", "7.1.2"), true);
    assert.equal(versionAtLeast("7.2.0", "7.1.2"), true);
    assert.equal(versionAtLeast("8.0.0", "7.1.2"), true);
    assert.equal(versionAtLeast("0.0.1", "0.0.0"), true);
  });

  it("rejects older versions", () => {
    assert.equal(versionAtLeast("7.1.1", "7.1.2"), false);
    assert.equal(versionAtLeast("7.0.99", "7.1.2"), false);
    assert.equal(versionAtLeast("6.99.99", "7.1.2"), false);
  });

  it("rejects malformed actual versions", () => {
    for (const value of [
      "", "7", "7.1", "7.1.2.0", "07.1.2", "7.01.2",
      "7.1.02", "7.1.-2", "+7.1.2", " 7.1.2", "7.1.2 ",
      "7.1.2-beta.1", "7.1.2+build.4", "7.1.2x",
      "999999999999999999999.1.2", null, undefined, 7.1
    ]) {
      assert.equal(versionAtLeast(value, "7.1.2"), false, String(value));
    }
  });

  it("rejects malformed minimum versions instead of comparing against them", () => {
    for (const value of ["7.1", "07.1.2", "7.1.-2", "7.1.2-beta.1", null, undefined]) {
      assert.equal(versionAtLeast("7.2.0", value), false, String(value));
    }
  });
});
