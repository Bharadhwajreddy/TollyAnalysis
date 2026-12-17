import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { MemoryStore, PgStore, publicIdOf, type FilmPollStore } from "@/lib/repositories/film-polls";

/* The same game storage contract, in memory and in Postgres (PGlite with the repo's migrations, 0004 included). */
beforeAll(async () => {
  const pg = new PGlite();
  const dir = join(process.cwd(), "db/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort())
    for (const stmt of readFileSync(join(dir, file), "utf8").split("--> statement-breakpoint")) if (stmt.trim()) await pg.exec(stmt);
  (globalThis as unknown as { __taDb?: unknown }).__taDb = drizzle(pg, { schema });
}, 60_000);

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe.each([
  ["memory", () => new MemoryStore() as FilmPollStore],
  ["postgres", () => new PgStore() as FilmPollStore],
])("poll game store (%s)", (name, make) => {
  it("says whether it survives a restart", () => {
    expect(make().persistent).toBe(name === "postgres");
  });

  it("keeps one call per film per device and lists calls by device and by film", async () => {
    const s = make();
    await s.vote("film-a-2026", A, { kind: "predict", value: "hit" });
    await s.vote("film-a-2026", A, { kind: "predict", value: "flop" });
    await s.vote("film-a-2026", B, { kind: "predict", value: "hit" });
    await s.vote("film-b-2026", A, { kind: "predict", value: "blockbuster" });
    await s.vote("film-b-2026", B, { kind: "rate", value: "4" });
    expect((await s.callsOf(A)).sort((x, y) => x.slug.localeCompare(y.slug))).toEqual([
      { slug: "film-a-2026", value: "flop" },
      { slug: "film-b-2026", value: "blockbuster" },
    ]);
    const on = await s.callsOn(["film-a-2026"]);
    expect(on.map((c) => `${c.deviceId.slice(0, 1)}:${c.value}`).sort()).toEqual(["1:flop", "2:hit"]);
    expect(await s.callsOn([])).toEqual([]);
    expect((await s.calledSlugs()).sort()).toEqual(["film-a-2026", "film-b-2026"]);
  });

  it("registers players once, with a public id that is a hash, not the cookie", async () => {
    const s = make();
    const p1 = await s.ensurePlayer(A);
    const p2 = await s.ensurePlayer(A);
    expect(p1).toEqual(p2);
    expect(p1.publicId).toMatch(/^[0-9a-f]{12}$/);
    expect(p1.publicId).toBe(await publicIdOf(A));
    expect(A).not.toContain(p1.publicId);
    expect((await s.playerByPublicId(p1.publicId))?.deviceId).toBe(A);
    expect(await s.playerByPublicId("000000000000")).toBeNull();
  });

  it("sets and clears a nickname", async () => {
    const s = make();
    await s.ensurePlayer(A);
    expect((await s.setNickname(B, "FDFS Charan")).nickname).toBe("FDFS Charan");
    expect((await s.player(B))?.nickname).toBe("FDFS Charan");
    expect((await s.players([A, B])).map((p) => p.deviceId).sort()).toEqual([A, B]);
    expect((await s.setNickname(B, null)).nickname).toBeNull();
  });
});
