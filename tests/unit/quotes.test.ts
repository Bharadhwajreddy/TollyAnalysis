import { describe, expect, it } from "vitest";
import { getFilmFacts } from "@/lib/film-facts";
import { plainText } from "@/lib/import/wikitext";
import { getLedger } from "@/lib/ledger";
import { quoteProblem, tidyQuote } from "@/lib/quote-check";

describe("quote check", () => {
  it.each([
    "The film was commercially successful, grossing a total of crore, and became his highest grossing film.",
    "It grossed ₹ crore worldwide.",
    "It was a commercial success grossing over .",
    "The film grossed  worldwide.",
    "It collected a share of () in its first week.",
    "By the end of its run, it had grossed a total of worldwide, with a net income of , marking a success.",
    "grossing crore on a budget of crore, making it the second biggest opener of 2024.",
  ])("hides a broken line: %s", (s) => {
    expect(tidyQuote(s)).toBeNull();
  });

  it.each([
    "The film grossed ₹1,200 crore worldwide and was declared a blockbuster.",
    "It made ₹3+ crore in its first weekend and crossed the 6-crore mark.",
    "Total collections were estimated at ₹3.81 crores and it was termed a super hit.",
    "Race Gurram completed 50 days in 159 centres.",
    "ఈ చిత్రం బాక్సాఫీస్ వద్ద పరాజయం పాలైంది",
  ])("keeps a clean line: %s", (s) => {
    expect(tidyQuote(s)).toBe(s);
  });

  it("tidies spacing slips and trims a line cut at the length limit back to a full clause", () => {
    expect(tidyQuote("He starred in Rocky (2008) , a box office flop.")).toBe("He starred in Rocky (2008), a box office flop.");
    const cut = `It became the second highest-grossing film in India, ${"and the fourth highest-grossing Indian film worldwide at the time of its release, ".repeat(3)}and registered the highest grossing day 1 for an Indian `.slice(0, 280);
    const t = tidyQuote(cut)!;
    expect(t.endsWith("…")).toBe(true);
    expect(quoteProblem(t)).toBeNull();
  });

  it("keeps the amount from Wikipedia money templates", () => {
    expect(plainText("grossing a total of {{INRConvert|216|c}}, and became")).toBe("grossing a total of ₹216 crore, and became");
    expect(plainText("grossed {{nowrap|{{INR}}60 crore}} worldwide")).toBe("grossed ₹60 crore worldwide");
    expect(plainText("a budget of {{INR|50}} crore")).toBe("a budget of ₹50 crore");
    expect(plainText("{{Indian Rupee|8 crore|link=yes}} gross")).toBe("₹8 crore gross");
    expect(plainText("{{US$|4.85 million|long=no}} overseas")).toBe("US$4.85 million overseas");
    expect(plainText("₹2,200 crore (US${{To USD|2200|India|year=2013}} million) worldwide")).toBe("₹2,200 crore worldwide");
    expect(plainText("{{INRConvert|740|m}} in India")).toBe("₹740 million in India");
  });
});

describe("every quote a film page shows", async () => {
  const ledger = await getLedger();
  const shown: { slug: string; quote: string }[] = [];
  for (const f of ledger.films) {
    const facts = await getFilmFacts(f);
    if (facts.quoted && facts.why) shown.push({ slug: f.slug, quote: facts.why });
  }

  it("there are quotes to check", () => {
    expect(shown.length).toBeGreaterThan(200);
  });

  it("has no dropped number, stray space, empty brackets, markup or cut-off ending", () => {
    const bad = shown.map((s) => ({ ...s, problem: quoteProblem(s.quote) })).filter((s) => s.problem);
    expect(bad).toEqual([]);
    for (const s of shown) {
      expect(s.quote, s.slug).not.toMatch(/\bof crores?\b|₹\s*crore|\s{2,}|\(\s*\)/i);
    }
  });

  it("never quotes a Wikipedia line with a dropped number (Akhanda: “grossing over crore”)", async () => {
    const f = ledger.films.find((x) => x.slug === "akhanda-2021")!;
    const facts = await getFilmFacts(f);
    expect(facts.quoted && facts.why?.includes("over crore")).toBeFalsy();
    expect(facts.quoted || facts.reportedOnly).toBe(true);
    // Rangasthalam (the earlier example) is now editor-checked and shows the checked note instead.
    const r = await getFilmFacts(ledger.films.find((x) => x.slug === "rangasthalam-2018")!);
    expect(r.why).not.toContain("total of crore");
  });
});
