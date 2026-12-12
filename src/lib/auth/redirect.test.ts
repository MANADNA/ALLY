import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it("garde les chemins internes", () => {
    expect(safeNextPath("/associations/inscription")).toBe("/associations/inscription");
  });
  it("refuse les redirections vers un autre site", () => {
    for (const bad of ["https://pirate.example", "//pirate.example", "/\\pirate.example", "pirate", null, undefined]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });
});
