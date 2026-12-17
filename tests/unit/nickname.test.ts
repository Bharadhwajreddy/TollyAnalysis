import { describe, expect, it } from "vitest";
import { NICK_MAX, checkNickname } from "@/lib/nickname";

const ok = (s: string) => checkNickname(s).ok;

describe("nickname filter", () => {
  it("accepts fan names, Telugu script and tidy spacing", () => {
    expect(ok("FDFS Charan")).toBe(true);
    expect(ok("Bunny_fan.99")).toBe(true);
    expect(ok("తారక్ ఫ్యాన్")).toBe(true);
    expect(checkNickname("  Mega   Power  Star ")).toEqual({ ok: true, value: "Mega Power Star" });
    expect(ok("Sussex Sid")).toBe(true);
  });
  it("enforces the length", () => {
    expect(ok("a")).toBe(false);
    expect(ok("x".repeat(NICK_MAX))).toBe(true);
    expect(ok("x".repeat(NICK_MAX + 1))).toBe(false);
    expect(ok("")).toBe(false);
    expect(checkNickname(42).ok).toBe(false);
  });
  it("refuses abuse in English, Telugu and Hindi, even dressed up", () => {
    for (const bad of ["fuck", "F.u.c.k fan", "fuuuuck", "sh1t", "b1tch", "dengu", "lanja", "madarchod", "Ch00tiya", "bsdk", "Mega dick"]) expect(ok(bad), bad).toBe(false);
  });
  it("keeps personal data and links off the table", () => {
    expect(ok("Ravi 9848012345")).toBe(false);
    expect(ok("ravi@mail")).toBe(false);
    expect(ok("www.mysite")).toBe(false);
    expect(ok("site.com fan")).toBe(false);
    expect(ok("12345")).toBe(false);
  });
  it("refuses names that pass for the site", () => {
    expect(ok("TollyAnalysis")).toBe(false);
    expect(ok("Admin")).toBe(false);
  });
});
