import { describe, expect, it } from "vitest";
import { aboutResult, cleanGenres, getFilmFacts, moneyText } from "@/lib/film-facts";
import { getLedger } from "@/lib/ledger";

describe("film facts", () => {
  it("keeps a reported range and formats single values", () => {
    expect(moneyText("₹25–35 crore", 30)).toBe("₹25–35 cr");
    expect(moneyText("₹1,042-1,100 crore", 1042)).toBe("₹1,042–1,100 cr");
    expect(moneyText("₹250 crore", 250)).toBe("₹250 cr");
    expect(moneyText("₹28 crore distributors' share", 28)).toBe("₹28 cr");
    expect(moneyText(null, null)).toBe("—");
  });

  it("quotes only source sentences that speak to the result", () => {
    expect(aboutResult("The film grossed ₹1,200 crore worldwide and was declared a blockbuster.")).toBe(true);
    expect(aboutResult("Race Gurram completed 50 days in 159 centres and 100 days in 26 centres.")).toBe(true);
    expect(aboutResult("ఈ చిత్రం బాక్సాఫీస్ వద్ద హిట్గా నమోదైంది.")).toBe(true);
    expect(aboutResult('Comic Book Resources cited it as the "best blockbuster of 2022" and felt that the film was new.')).toBe(false);
    expect(aboutResult("Even Naresh the only star attraction in the cast turns out to be a dud.")).toBe(false);
  });

  it("shows RRR's verdict as reported, not as a critic's quote", async () => {
    const f = (await getLedger()).films.find((x) => x.slug === "rrr-2022");
    expect(f).toBeDefined();
    const facts = await getFilmFacts(f!);
    expect(facts.quoted).toBe(false);
    expect(facts.reportedOnly).toBe(true);
  });

  it("turns Wikidata genres into short labels", () => {
    expect(cleanGenres(["drama film", "fantasy film", "action film"])).toEqual(["Fantasy", "Action"]);
    expect(cleanGenres(["drama film"])).toEqual(["Drama"]);
    expect(cleanGenres(["soundtrack", "romantic comedy film", "action film", "war film", "spy film"])).toHaveLength(3);
  });

  it("gives the film page its pillars as 0–100 scores, never a raw rating", async () => {
    const ledger = await getLedger();
    const f = ledger.films.find((x) => x.title === "Baahubali 2: The Conclusion");
    expect(f).toBeDefined();
    const facts = await getFilmFacts(f!);
    expect(facts.pillars).not.toBeNull();
    for (const v of Object.values(facts.pillars!)) {
      if (v === null) continue;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
    expect(Object.keys(facts)).not.toContain("rating");
    expect(facts.multiple).toBeGreaterThan(7);
  });
});
