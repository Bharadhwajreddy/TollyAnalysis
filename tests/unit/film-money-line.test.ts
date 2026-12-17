import { describe, expect, it } from "vitest";
import { verdictOf } from "@/components/home2/util";
import { mark } from "@/lib/director-rows";
import { getFilmFacts } from "@/lib/film-facts";
import { getLedger } from "@/lib/ledger";
import { moneyLine } from "@/lib/voice";

describe("money line vs the verdict on the same film page", () => {
  it("never calls a reported hit “not a hit”, and never calls a reported flop a hit", () => {
    expect(moneyLine(1.2, "hit", "Hit")).not.toMatch(/not a hit/i);
    expect(moneyLine(1.2, "hit", "Super hit")).toMatch(/The super hit tag is what the trade reported\./);
    expect(moneyLine(0.6, "blockbuster", "Blockbuster")).toMatch(/reported as a blockbuster/);
    expect(moneyLine(3, "flop", "Flop")).toMatch(/reported as a flop/);
    expect(moneyLine(3, "average", "Above average")).toMatch(/reported as an above average/);
    expect(moneyLine(6, "disaster", "Disaster")).not.toMatch(/banners/);
    // Without a verdict (or when they agree) the plain rule lines stay.
    expect(moneyLine(1.2, "flop", "Flop")).toMatch(/not a hit/i);
    expect(moneyLine(2.5, "hit", "Hit")).toMatch(/That’s a hit in our books\./);
    expect(moneyLine(1.2, "recent")).toMatch(/not a hit/i);
  });

  it("sweeps every film page: the line under the money box agrees with the verdict shown", async () => {
    const ledger = await getLedger();
    const bad: string[] = [];
    let checked = 0;
    for (const f of ledger.films) {
      const facts = await getFilmFacts(f);
      const shown = verdictOf(mark(f));
      const line = moneyLine(facts.multiple, f.outcome, shown);
      if (!line) continue;
      checked++;
      const won = f.outcome === "hit" || f.outcome === "blockbuster";
      const lost = f.outcome === "average" || f.outcome === "flop" || f.outcome === "disaster";
      if (won && /not a hit|fell short of the budget\. Satellite/i.test(line)) bad.push(`${f.slug}: ${shown} but “${line}”`);
      if (lost && /a hit in our books|banners/.test(line)) bad.push(`${f.slug}: ${shown} but “${line}”`);
    }
    expect(checked).toBeGreaterThan(150);
    expect(bad).toEqual([]);
  });

  it("They Call Him OG keeps its reported verdict and no longer says “not a hit” beside it", async () => {
    const f = (await getLedger()).films.find((x) => x.slug === "they-call-him-og-2025")!;
    const facts = await getFilmFacts(f);
    const line = moneyLine(facts.multiple, f.outcome, verdictOf(mark(f)))!;
    expect(f.outcome).toBe("hit");
    expect(line).not.toMatch(/not a hit/i);
  });
});
