import { describe, expect, it } from "vitest";
import { isReleased } from "@/lib/polls";
import { getFilmPollStore, tallyPoll } from "@/lib/repositories/film-polls";

describe("audience poll", () => {
  it("counts predictions and ratings, and marks this device's vote", () => {
    const r = tallyPoll(
      "dada-2026",
      false,
      [
        { kind: "predict", value: "hit" },
        { kind: "predict", value: "hit" },
        { kind: "predict", value: "flop" },
        { kind: "rate", value: "4" },
        { kind: "rate", value: "5" },
        { kind: "predict", value: "nonsense" },
      ],
      [{ kind: "predict", value: "flop" }],
    );
    expect(r.predict.total).toBe(3);
    expect(r.predict.counts).toEqual({ blockbuster: 0, hit: 2, average: 0, flop: 1 });
    expect(r.rate).toEqual({ total: 2, counts: { "1": 0, "2": 0, "3": 0, "4": 1, "5": 1 }, avg: 4.5 });
    expect(r.mine).toEqual({ predict: "flop" });
  });

  it("keeps one vote per device and kind (voting again replaces it)", async () => {
    const store = getFilmPollStore();
    await store.vote("test-film-2026", "a", { kind: "predict", value: "hit" });
    await store.vote("test-film-2026", "a", { kind: "predict", value: "flop" });
    await store.vote("test-film-2026", "b", { kind: "predict", value: "flop" });
    const r = tallyPoll("test-film-2026", false, await store.votes("test-film-2026"), await store.mine("test-film-2026", "a"));
    expect(r.predict.total).toBe(2);
    expect(r.predict.counts.flop).toBe(2);
    expect(r.mine.predict).toBe("flop");
  });

  it("a film counts as released from its date in India", () => {
    expect(isReleased("2026-12-04", new Date("2026-12-03T19:00:00Z"))).toBe(true); // 00:30 IST on the 4th
    expect(isReleased("2026-12-04", new Date("2026-12-03T18:00:00Z"))).toBe(false);
    expect(isReleased(null)).toBe(false);
  });
});
