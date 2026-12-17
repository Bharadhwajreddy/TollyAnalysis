import { describe, expect, it } from "vitest";
import { CALLS, POINTS_RIGHT, POINTS_STREAK, callsLine, collapseVerdict, fridayOf, generatePolls, leaderboard, scoreCalls, type PollRelease } from "@/lib/poll-game";
import type { Prediction } from "@/lib/polls-shared";

describe("verdicts collapse onto the four calls", () => {
  it("maps all eight trade verdicts", () => {
    expect(collapseVerdict("blockbuster")).toBe("blockbuster");
    expect(collapseVerdict("super_hit")).toBe("hit");
    expect(collapseVerdict("hit")).toBe("hit");
    expect(collapseVerdict("above_average")).toBe("average");
    expect(collapseVerdict("average")).toBe("average");
    expect(collapseVerdict("below_average")).toBe("average");
    expect(collapseVerdict("flop")).toBe("flop");
    expect(collapseVerdict("disaster")).toBe("flop");
  });
  it("falls back to the coarse outcome, and leaves unjudged films open", () => {
    expect(collapseVerdict(null, "disaster")).toBe("flop");
    expect(collapseVerdict(null, "recent")).toBeNull();
    expect(collapseVerdict(null, "unknown")).toBeNull();
    expect(collapseVerdict(null, "ott")).toBeNull();
    expect(collapseVerdict(undefined)).toBeNull();
  });
  it("offers the options worst to best", () => {
    expect(CALLS).toEqual(["flop", "average", "hit", "blockbuster"]);
  });
});

describe("poll generation from the releases", () => {
  const rel = (slug: string, date: string, kind: PollRelease["kind"] = "theatrical", heroes: string[] = []): PollRelease => ({ slug, title: slug, date, kind, heroes });
  const releases = [
    rel("old", "2026-10-30", "theatrical", ["nani"]),
    rel("closed-big", "2026-12-04", "theatrical", ["naga-chaitanya"]),
    rel("small", "2026-12-18"),
    rel("big", "2026-12-18", "theatrical", ["allari-naresh"]),
    rel("thursday", "2026-12-24", "theatrical", ["balakrishna"]),
    rel("ott-nobody", "2026-12-25", "ott"),
    rel("ott-star", "2026-12-25", "ott", ["nani"]),
    rel("dubbed-star", "2026-12-25", "dubbed", ["dhanush"]),
    rel("far", "2027-03-05", "theatrical", ["prabhas"]),
  ];
  const polls = generatePolls(releases, { today: "2026-12-17" });
  const slugs = polls.map((p) => p.slug);

  it("covers the next few Fridays and the last few, nothing older or further", () => {
    expect(slugs).toContain("closed-big");
    expect(slugs).toContain("thursday");
    expect(slugs).not.toContain("old");
    expect(slugs).not.toContain("far");
  });
  it("skips direct-to-OTT films without a tracked hero, keeps dubbed and star OTT films", () => {
    expect(slugs).not.toContain("ott-nobody");
    expect(slugs).toContain("ott-star");
    expect(slugs).toContain("dubbed-star");
  });
  it("marks open polls, big releases and the Friday of each week, big ones first", () => {
    const by = new Map(polls.map((p) => [p.slug, p]));
    expect(by.get("closed-big")!.open).toBe(false);
    expect(by.get("big")!.open).toBe(true);
    expect(by.get("big")!.big).toBe(true);
    expect(by.get("small")!.big).toBe(false);
    expect(by.get("ott-star")!.big).toBe(false);
    expect(by.get("thursday")!.fri).toBe("2026-12-25");
    expect(slugs.indexOf("big")).toBeLessThan(slugs.indexOf("small"));
    expect(polls.every((p) => p.question === "Hit or flop?")).toBe(true);
  });
  it("closes a poll on release day", () => {
    expect(generatePolls([rel("today", "2026-12-17")], { today: "2026-12-17" })[0].open).toBe(false);
    expect(generatePolls([rel("tmrw", "2026-12-18")], { today: "2026-12-17" })[0].open).toBe(true);
  });
  it("puts a Thursday or Saturday release in its Friday's week", () => {
    expect(fridayOf("2026-12-24")).toBe("2026-12-25");
    expect(fridayOf("2026-12-26")).toBe("2026-12-25");
    expect(fridayOf("2026-12-28")).toBe("2026-12-25"); // Monday: still last Friday's week
    expect(fridayOf("2026-12-29")).toBe("2027-01-01"); // Tuesday: the new week
  });
});

describe("scoring: you called it", () => {
  const v = new Map<string, Prediction>([
    ["a", "hit"],
    ["b", "flop"],
    ["c", "blockbuster"],
    ["d", "average"],
  ]);
  it("scores right calls, with a streak bonus, and keeps unsettled calls pending", () => {
    const r = scoreCalls(
      [
        { slug: "a", date: "2026-01-01", value: "hit" },
        { slug: "b", date: "2026-02-01", value: "flop" },
        { slug: "c", date: "2026-03-01", value: "blockbuster" },
        { slug: "d", date: "2026-04-01", value: "hit" },
        { slug: "e", date: "2026-05-01", value: "hit" },
      ],
      v,
    );
    expect(r.settled).toBe(4);
    expect(r.right).toBe(3);
    expect(r.pending).toBe(1);
    expect(r.best).toBe(3);
    expect(r.streak).toBe(0);
    expect(r.points).toBe(3 * POINTS_RIGHT + 2 * POINTS_STREAK);
    expect(callsLine(r)).toBe("Your calls: 3/4 right");
  });
  it("orders calls by release date, whatever order they come in", () => {
    const r = scoreCalls(
      [
        { slug: "d", date: "2026-04-01", value: "average" },
        { slug: "a", date: "2026-01-01", value: "flop" },
        { slug: "b", date: "2026-02-01", value: "flop" },
      ],
      v,
    );
    expect(r.calls.map((c) => c.slug)).toEqual(["a", "b", "d"]);
    expect(r.streak).toBe(2);
    expect(r.points).toBe(2 * POINTS_RIGHT + POINTS_STREAK);
  });
  it("reads right with no calls, only pending calls, and zero right", () => {
    expect(callsLine(scoreCalls([], v))).toBe("Your calls: none yet");
    expect(callsLine(scoreCalls([{ slug: "zz", date: null, value: "hit" }], v))).toBe("Your calls: 1 waiting on the verdict");
    const zero = scoreCalls([{ slug: "a", date: "2026-01-01", value: "flop" }], v);
    expect(callsLine(zero)).toBe("Your calls: 0/1 right");
    expect(zero.points).toBe(0);
  });
});

describe("callers' table", () => {
  it("ranks by points, then right calls, then fewer misses; ties share a rank; no zero scores", () => {
    const t = leaderboard([
      { publicId: "aaa", nickname: "Charan", points: 25, right: 2, settled: 2, best: 2 },
      { publicId: "bbb", nickname: null, points: 25, right: 2, settled: 2, best: 2 },
      { publicId: "ccc", nickname: "Bunny", points: 30, right: 3, settled: 5, best: 1 },
      { publicId: "ddd", nickname: "Late", points: 25, right: 2, settled: 4, best: 1 },
      { publicId: "eee", nickname: "Zero", points: 0, right: 0, settled: 3, best: 0 },
    ]);
    expect(t.map((r) => [r.publicId, r.rank])).toEqual([
      ["ccc", 1],
      ["aaa", 2],
      ["bbb", 2],
      ["ddd", 4],
    ]);
  });
});
