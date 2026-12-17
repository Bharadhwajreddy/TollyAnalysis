import { describe, expect, it } from "vitest";
import { weekWinner } from "@/lib/friday/winner";
import type { HubFilm } from "@/lib/friday/data";

const film = (title: string, gross: number | null) => ({ title, latest: gross === null ? null : { grossCr: gross } }) as unknown as HubFilm;

describe("week winner", () => {
  it("is null when no film has a reported total", () => {
    expect(weekWinner({ films: [film("A", null)] })).toBeNull();
  });
  it("picks the top reported total and the lead over the next", () => {
    const w = weekWinner({ films: [film("A", 12.4), film("B", null), film("C", 30.15)] })!;
    expect(w.f.title).toBe("C");
    expect(w.next?.title).toBe("A");
    expect(w.lead).toBe(17.75);
    expect(w.field).toBe(2);
  });
  it("has no lead when it is the only one counted", () => {
    const w = weekWinner({ films: [film("A", 5)] })!;
    expect(w.next).toBeNull();
    expect(w.lead).toBeNull();
  });
});
