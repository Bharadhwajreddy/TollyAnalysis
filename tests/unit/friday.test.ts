import { describe, expect, it } from "vitest";
import weeks from "@/lib/data/friday/weeks.json";
import { boxOfficePoints, dayOf, infoboxGrossPoint, infoboxMoney, ottOf } from "@/lib/friday/extract";
import { parseEditorCsv } from "@/lib/friday/manual";
import { type EditorRow, type Fetched, fridayOf, fridaysBetween, latestGross, mergeFilm, parseCrore, recovery } from "@/lib/friday/merge";
import type { FridayData, FridayFilm, Money, Source } from "@/lib/friday/types";

const src: Source = { name: "Zoom TV", url: "https://example.com/report", via: "https://en.wikipedia.org/wiki/X" };
const ed: Source = { name: "Editor outlet", url: "https://example.com/editor", via: null };
const money = (lo: number, hi = lo, s = src): Money => ({ lowCr: lo, highCr: hi, source: s });

const fetched = (over: Partial<Fetched> = {}): Fetched => ({
  id: "test-film-2026",
  title: "Test Film",
  date: "2026-12-04",
  kind: "theatrical",
  language: null,
  director: "A Director",
  cast: ["A Hero"],
  wiki: "Test Film",
  listedBy: { name: "Wikipedia: List of Telugu films of 2026", url: "https://en.wikipedia.org/wiki/List", via: null },
  budget: money(80),
  dayWise: [{ date: "2026-12-04", day: 1, grossCr: 18.27, scope: "worldwide", source: src }],
  ott: null,
  ...over,
});

describe("Friday weeks", () => {
  it("puts a date in its Friday's week (Monday to Sunday)", () => {
    expect(fridayOf("2026-12-18")).toBe("2026-12-18"); // Friday
    expect(fridayOf("2026-12-17")).toBe("2026-12-18"); // Thursday opening joins Friday
    expect(fridayOf("2026-12-24")).toBe("2026-12-25");
    expect(fridayOf("2026-11-14")).toBe("2026-11-13"); // Saturday belongs to the Friday before
    expect(fridayOf("2026-12-20")).toBe("2026-12-18"); // Sunday
    expect(fridayOf("2026-12-21")).toBe("2026-12-25"); // Monday starts a new week
    expect(fridaysBetween("2026-12-17", "2027-01-15")).toEqual(["2026-12-18", "2026-12-25", "2027-01-01", "2027-01-08", "2027-01-15"]);
  });

  it("reads crore amounts and ranges, and refuses anything else", () => {
    expect(parseCrore("80")).toEqual({ lowCr: 80, highCr: 80 });
    expect(parseCrore("₹55–60 crore")).toEqual({ lowCr: 55, highCr: 60 });
    expect(parseCrore("1,250.5 cr")).toEqual({ lowCr: 1250.5, highCr: 1250.5 });
    expect(parseCrore("75 lakh")).toEqual({ lowCr: 0.75, highCr: 0.75 });
    expect(parseCrore("about a lot")).toBeNull();
    expect(parseCrore("60-50")).toBeNull();
  });
});

describe("merging a fresh read into the stored entry", () => {
  const today = "2026-12-17";

  it("an editor value wins over the fetched one, and stays editor-owned", () => {
    const rows: EditorRow[] = [{ field: "budget", money: money(90, 90, ed) }];
    const out = mergeFilm(undefined, fetched(), rows, today);
    expect(out.budget).toEqual(money(90, 90, ed));
    expect(out.editor).toEqual(["budget"]);
    // Next week Wikipedia changes its budget: the editor's figure still stands.
    const again = mergeFilm(out, fetched({ budget: money(70) }), rows, "2026-12-24");
    expect(again.budget?.lowCr).toBe(90);
  });

  it("is idempotent: the same inputs give the same entry and do not move the change stamp", () => {
    const first = mergeFilm(undefined, fetched(), [], "2026-12-10");
    const second = mergeFilm(first, fetched(), [], today);
    expect(second).toBe(first);
    expect(second.updatedAt).toBe("2026-12-10");
    const third = mergeFilm(second, fetched(), [], "2026-12-20");
    expect(JSON.stringify(third)).toBe(JSON.stringify(first));
  });

  it("moves the change stamp only when something changed", () => {
    const first = mergeFilm(undefined, fetched(), [], "2026-12-10");
    const next = mergeFilm(first, fetched({ dayWise: [{ date: "2026-12-15", day: null, grossCr: 69.05, scope: "worldwide", source: src }] }), [], today);
    expect(next.updatedAt).toBe(today);
  });

  it("keeps day-wise reports across runs, and an editor point replaces a fetched one on the same date", () => {
    const first = mergeFilm(undefined, fetched(), [], "2026-12-10");
    const later = mergeFilm(first, fetched({ dayWise: [{ date: "2026-12-15", day: null, grossCr: 69.05, scope: "worldwide", source: src }] }), [], today);
    expect(later.dayWise.map((p) => p.grossCr)).toEqual([18.27, 69.05]);
    const edited = mergeFilm(later, fetched({ dayWise: [] }), [{ field: "gross", point: { date: "2026-12-04", day: 1, grossCr: 18.5, scope: "worldwide", source: ed, editor: true } }], today);
    expect(edited.dayWise.map((p) => [p.grossCr, !!p.editor])).toEqual([
      [18.5, true],
      [69.05, false],
    ]);
    expect(latestGross(edited)?.grossCr).toBe(69.05);
  });

  it("keeps the last sourced value when a source goes quiet, and drops an editor value once its row is gone", () => {
    const first = mergeFilm(undefined, fetched({ ott: { date: null, platform: "ZEE5", source: src } }), [], "2026-12-10");
    const quiet = mergeFilm(first, fetched({ budget: null, ott: null }), [], today);
    expect(quiet.budget?.lowCr).toBe(80);
    expect(quiet.ott?.platform).toBe("ZEE5");
    const withEditor = mergeFilm(quiet, fetched(), [{ field: "ott", ott: { date: "2027-01-01", platform: "Prime Video", source: ed } }], today);
    expect(withEditor.ott?.platform).toBe("Prime Video");
    const removed = mergeFilm(withEditor, fetched({ ott: null }), [], today);
    expect(removed.ott).toBeNull();
    expect(removed.editor).toEqual([]);
  });

  it("never sets a verdict or a break-even figure on its own", () => {
    const out = mergeFilm(undefined, fetched(), [], today);
    expect(out.verdict).toBeNull();
    expect(out.breakEven).toBeNull();
    const called = mergeFilm(out, fetched(), [{ field: "verdict", value: "flop", source: ed }], today);
    expect(called.verdict).toEqual({ value: "flop", source: ed });
  });

  it("re-merges a stored film that was not re-read, keeping its data", () => {
    const first = mergeFilm(undefined, fetched(), [], "2026-12-10");
    expect(mergeFilm(first, null, [], today)).toBe(first);
  });
});

describe("break-even and recovery", () => {
  it("measures gross against the budget's upper end when there is no trade break-even", () => {
    const r = recovery(30, null, money(55, 60));
    expect(r).toMatchObject({ basis: "budget", targetCr: 60, ratio: 0.5, fill: 50, status: "halfway" });
  });

  it("prefers the trade's break-even figure over the budget", () => {
    const r = recovery(69.05, money(75), money(80));
    expect(r.basis).toBe("break_even");
    expect(r.targetCr).toBe(75);
    expect(r.status).toBe("close");
    expect(r.fill).toBeCloseTo(92.1, 1);
  });

  it("caps the bar at full and calls anything past the target recovered", () => {
    const r = recovery(88.66, null, money(60));
    expect(r.status).toBe("recovered");
    expect(r.fill).toBe(100);
    expect(r.ratio).toBeCloseTo(1.478, 3);
    expect(recovery(60, null, money(60)).status).toBe("recovered");
  });

  it("has bands for a slow start and says unknown when a side is missing", () => {
    expect(recovery(19.81, null, money(50)).status).toBe("early");
    expect(recovery(null, null, money(50))).toMatchObject({ status: "unknown", ratio: null, fill: 0 });
    expect(recovery(20, null, null)).toMatchObject({ status: "unknown", basis: null });
  });
});

describe("editor entries", () => {
  const csv = [
    "title,release_date,field,value,as_of,source_url,source_name,checked_on,notes",
    "Alcohol,2026-12-18,budget,25,,https://example.com/a,Example,2026-12-17,",
    "Alcohol,2026-12-18,gross,6.5,2026-12-20,https://example.com/b,,2026-12-21,",
    "Alcohol,2026-12-18,verdict,Super hit,,https://example.com/c,,2026-12-21,",
    "Alcohol,2026-12-18,verdict,mega hit,,https://example.com/c,,2026-12-21,",
    "Alcohol,2026-12-18,break_even,30,,,,2026-12-21,no link",
    "New One,2026-12-18,film,ott,,https://example.com/d,,2026-12-21,",
  ].join("\n");
  const e = parseEditorCsv(csv);

  it("reads rows with a source, works out the day, and reports the rest", () => {
    const rows = e.byFilm.get("alcohol|2026") ?? [];
    expect(rows.find((r) => r.field === "budget")).toMatchObject({ money: { lowCr: 25, highCr: 25, source: { name: "Example" } } });
    expect(rows.find((r) => r.field === "gross")).toMatchObject({ point: { date: "2026-12-20", day: 3, grossCr: 6.5, editor: true, source: { name: "example.com" } } });
    expect(rows.find((r) => r.field === "verdict")).toMatchObject({ value: "super_hit" });
    expect(rows.filter((r) => r.field === "verdict")).toHaveLength(1);
    expect(e.problems.some((p) => p.includes("mega hit"))).toBe(true);
    expect(e.problems.some((p) => p.includes("needs a source_url"))).toBe(true);
    expect(e.added).toEqual([{ title: "New One", date: "2026-12-18", kind: "ott", source: { name: "example.com", url: "https://example.com/d", via: null } }]);
  });
});

describe("reading a Wikipedia article", () => {
  const raw = `{{Infobox film
| name = Test Film
| budget = {{INR}}80 crore<ref name="dc">{{Cite web |url=https://dc.example/budget |title=Budget |website=[[Deccan Chronicle]] |date=26 April 2026}}</ref>
| gross = {{INR}}69.05 crore<ref name="zoom">{{Cite web |url=https://zoom.example/update |title=Nears Rs 70 Crore |work=[[Zoom (Indian TV channel)|Zoom TV]] |date=15 December 2026}}</ref>
}}
== Release ==
=== Home media ===
According to reports, [[ZEE5]] acquired the streaming rights for {{INR}}48 crore.<ref>{{Cite web|url=https://ce.example/deal|title=Deal|work=Cinema Express}}</ref>

== Reception ==
=== Box office ===
The film recorded a net domestic opening-day box office of {{INR}}8.65 crore, with a gross domestic collection of {{INR}}10.27 crore. Combined with ₹8 crore from overseas markets, the film's total global opening-day box office reached {{INR}}18.27 crore. While decent, it falls short.<ref name="open">{{Cite web |url=https://zoom.example/opening |title=Opening |work=Zoom TV |date=5 December 2026}}</ref>
The film's global box office for its opening weekend (3 day) was approximately {{INR}}40.1 crore.<ref>{{Cite web |url=https://t2b.example/3days |title=3 days |website=T2BLive.com}}</ref>
In India alone it netted {{INR}}30 crore in 5 days.<ref name="zoom" />

=== Critical response ===
It grossed {{INR}}999 crore in a reviewer's dream.
`;

  it("takes the infobox budget and gross with the report they cite", () => {
    expect(infoboxMoney(raw, "budget", "Test Film")).toEqual({ lowCr: 80, highCr: 80, source: { name: "Deccan Chronicle", url: "https://dc.example/budget", via: "https://en.wikipedia.org/wiki/Test_Film" } });
    const g = infoboxGrossPoint(raw, "2026-12-04", "Test Film", "2026-12-17");
    expect(g).toMatchObject({ date: "2026-12-15", day: null, grossCr: 69.05, source: { name: "Zoom TV", url: "https://zoom.example/update" } });
  });

  it("finds worldwide running totals on a known day, and skips India-only figures and other sections", () => {
    const pts = boxOfficePoints(raw, "2026-12-04", "Test Film");
    expect(pts.map((p) => [p.day, p.date, p.grossCr, p.source.url])).toEqual([
      [1, "2026-12-04", 18.27, "https://zoom.example/opening"],
      [3, "2026-12-06", 40.1, "https://t2b.example/3days"],
    ]);
  });

  it("works out the day from the wording", () => {
    expect(dayOf("opening-day gross", "2026-12-04")).toBe(1);
    expect(dayOf("over its opening weekend", "2026-12-04")).toBe(3); // Friday to Sunday
    expect(dayOf("over its opening weekend", "2026-12-24")).toBe(4); // Thursday to Sunday
    expect(dayOf("within 13 days of its run", "2026-12-04")).toBe(13);
    expect(dayOf("in its ninth day of release", "2026-12-04")).toBe(9);
    expect(dayOf("first week total", "2026-12-04")).toBe(7);
    expect(dayOf("a strong run", "2026-12-04")).toBeNull();
  });

  it("reads a streaming date, and a rights deal as platform only", () => {
    expect(ottOf(raw, "2026-12-04", "Test Film")).toMatchObject({ date: null, platform: "ZEE5", source: { url: "https://ce.example/deal" } });
    const dated = "== Home media ==\nThe film started streaming on JioHotstar from 11 December 2026 in five languages.<ref>{{Cite web|url=https://x.example/ott|title=OTT}}</ref>\n";
    expect(ottOf(dated, "2026-11-13", "Y")).toMatchObject({ date: "2026-12-11", platform: "JioHotstar" });
    const nextYear = "== Home media ==\nIt will premiere on Netflix on 9 January.<ref>{{Cite web|url=https://x.example/n|title=N}}</ref>\n";
    expect(ottOf(nextYear, "2026-12-04", "Y")).toMatchObject({ date: "2027-01-09", platform: "Netflix" });
  });
});

describe("the stored data", () => {
  const d = weeks as FridayData;
  const films: FridayFilm[] = d.weeks.flatMap((w) => w.films);

  it("is versioned and dated, with weeks in order and each film in its own Friday's week", () => {
    expect(d.version).toBe(1);
    expect(d.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d.weeks.map((w) => w.friday)).toEqual([...d.weeks.map((w) => w.friday)].sort());
    for (const w of d.weeks) for (const f of w.films) expect(fridayOf(f.date)).toBe(w.friday);
    expect(new Set(films.map((f) => f.id)).size).toBe(films.length);
  });

  it("carries a source on every number, and day-wise reports in date order", () => {
    for (const f of films) {
      for (const m of [f.budget, f.breakEven]) if (m) expect(m.source.name && (m.source.url || m.source.name)).toBeTruthy();
      for (const p of f.dayWise) {
        expect(p.source.name).toBeTruthy();
        expect(p.grossCr).toBeGreaterThan(0);
      }
      expect(f.dayWise.map((p) => p.date)).toEqual([...f.dayWise.map((p) => p.date)].sort());
      if (f.ott) expect(f.ott.source.name).toBeTruthy();
      if (f.verdict) expect(f.verdict.source.url).toMatch(/^https?:\/\//);
    }
  });

  it("covers December 2026", () => {
    const dec = films.filter((f) => f.date.startsWith("2026-12"));
    expect(dec.length).toBeGreaterThanOrEqual(5);
    expect(dec.some((f) => f.dayWise.length > 0)).toBe(true);
  });
});
