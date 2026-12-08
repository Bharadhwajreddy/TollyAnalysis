import { describe, expect, it } from "vitest";
import { leftOutDetail, leftOutKind } from "@/lib/left-out";

describe("why a film is left out, in plain words", () => {
  it("folds the credit notes into a few reasons", () => {
    expect(leftOutKind("Excluded: billed #3 (supporting role)")).toBe("supporting");
    expect(leftOutKind("Excluded: cameo / special / voice appearance (notes: Special appearance)")).toBe("cameo");
    expect(leftOutKind("Excluded: not listed in the film's starring credits")).toBe("notStarring");
    expect(leftOutKind("Excluded: no Telugu release found (notes: Tamil only)")).toBe("notTelugu");
    expect(leftOutKind("Excluded: Kannada film")).toBe("notTelugu");
    expect(leftOutKind("Excluded: not yet released (notes: 2027)")).toBe("unreleased");
    expect(leftOutKind("Excluded: Editorial: Hindi version of Ghazi, which already counts")).toBe("otherVersion");
    expect(leftOutKind("Excluded: Editorial: antagonist role in a Vijay film")).toBe("supporting");
  });
  it("falls back to the role when the note says nothing useful", () => {
    expect(leftOutKind(null, "cameo")).toBe("cameo");
    expect(leftOutKind("", "supporting")).toBe("supporting");
  });
  it("keeps the editors' words for one-off decisions", () => {
    expect(leftOutDetail("Excluded: Editorial: supporting role in a Mohanlal film (he directed it) (notes: x)")).toBe("supporting role in a Mohanlal film (he directed it)");
    expect(leftOutDetail("Excluded: billed #2 (supporting role)")).toBeNull();
  });
});
