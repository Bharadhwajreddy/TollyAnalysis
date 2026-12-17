import "server-only";
import { serverEnv } from "@/lib/env";
import { PREDICTIONS, type PollResults, type Prediction } from "@/lib/polls-shared";

/**
 * One prediction (before release) and one rating (after release) per device and film.
 * Postgres (tables film_polls and poll_players) when DATABASE_URL is set; otherwise in memory, so votes, players and
 * nicknames do not survive a restart (the UI says so: `persistent`).
 */
export type PollKind = "predict" | "rate";
export interface PollVote {
  kind: PollKind;
  value: string;
}

export interface PollPlayer {
  deviceId: string;
  publicId: string;
  nickname: string | null;
}

/** One prediction, with who made it: what the game settles against the verdicts. */
export interface DeviceCall {
  slug: string;
  deviceId: string;
  value: string;
}

export interface FilmPollStore {
  /** True when votes survive a restart (Postgres); false for the in-memory fallback. */
  readonly persistent: boolean;
  vote(slug: string, deviceId: string, v: PollVote): Promise<void>;
  votes(slug: string): Promise<PollVote[]>;
  mine(slug: string, deviceId: string): Promise<PollVote[]>;
  /** Every prediction this device has made, any film. */
  callsOf(deviceId: string): Promise<{ slug: string; value: string }[]>;
  /** Every prediction on these films (the films that have a verdict), for the callers' table. */
  callsOn(slugs: string[]): Promise<DeviceCall[]>;
  /** Films with at least one prediction. */
  calledSlugs(): Promise<string[]>;
  /** Registers the device as a player (no-op when it already is) and returns its row. */
  ensurePlayer(deviceId: string): Promise<PollPlayer>;
  player(deviceId: string): Promise<PollPlayer | null>;
  playerByPublicId(publicId: string): Promise<PollPlayer | null>;
  players(deviceIds: string[]): Promise<PollPlayer[]>;
  setNickname(deviceId: string, nickname: string | null): Promise<PollPlayer>;
}

/**
 * The id a player shows in public (share links, the callers' table): a one-way hash of the device id, so the
 * cookie value itself never leaves the browser and cannot be lifted from a link.
 */
export async function publicIdOf(deviceId: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tolly-caller:${deviceId}`));
  return [...new Uint8Array(buf).slice(0, 6)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Count the votes for one film. */
export function tallyPoll(slug: string, released: boolean, votes: PollVote[], mine: PollVote[]): PollResults {
  const predict = Object.fromEntries(PREDICTIONS.map((p) => [p, 0])) as Record<Prediction, number>;
  const rate = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } as PollResults["rate"]["counts"];
  let pt = 0;
  let rt = 0;
  let sum = 0;
  for (const v of votes) {
    if (v.kind === "predict" && v.value in predict) {
      predict[v.value as Prediction]++;
      pt++;
    } else if (v.kind === "rate" && v.value in rate) {
      rate[v.value as keyof typeof rate]++;
      rt++;
      sum += Number(v.value);
    }
  }
  const myP = mine.find((m) => m.kind === "predict")?.value as Prediction | undefined;
  const myR = mine.find((m) => m.kind === "rate")?.value;
  return {
    slug,
    released,
    predict: { total: pt, counts: predict },
    rate: { total: rt, counts: rate, avg: rt ? Math.round((sum / rt) * 10) / 10 : null },
    mine: { ...(myP ? { predict: myP } : {}), ...(myR ? { rate: Number(myR) } : {}) },
  };
}

export class MemoryStore implements FilmPollStore {
  readonly persistent = false;
  private rows = new Map<string, Map<string, string>>(); // `${slug}|${kind}` → device → value
  private people = new Map<string, PollPlayer>();
  async vote(slug: string, deviceId: string, v: PollVote) {
    const k = `${slug}|${v.kind}`;
    if (!this.rows.has(k)) this.rows.set(k, new Map());
    this.rows.get(k)!.set(deviceId, v.value);
  }
  async votes(slug: string) {
    return (["predict", "rate"] as const).flatMap((kind) => [...(this.rows.get(`${slug}|${kind}`)?.values() ?? [])].map((value) => ({ kind, value })));
  }
  async mine(slug: string, deviceId: string) {
    return (["predict", "rate"] as const).flatMap((kind) => {
      const value = this.rows.get(`${slug}|${kind}`)?.get(deviceId);
      return value ? [{ kind, value }] : [];
    });
  }
  async callsOf(deviceId: string) {
    const out: { slug: string; value: string }[] = [];
    for (const [k, m] of this.rows) {
      const [slug, kind] = k.split("|");
      const value = kind === "predict" ? m.get(deviceId) : undefined;
      if (value) out.push({ slug, value });
    }
    return out;
  }
  async callsOn(slugs: string[]) {
    return slugs.flatMap((slug) => [...(this.rows.get(`${slug}|predict`) ?? [])].map(([deviceId, value]) => ({ slug, deviceId, value })));
  }
  async calledSlugs() {
    return [...this.rows].filter(([k, m]) => k.endsWith("|predict") && m.size > 0).map(([k]) => k.split("|")[0]);
  }
  async ensurePlayer(deviceId: string) {
    let p = this.people.get(deviceId);
    if (!p) {
      p = { deviceId, publicId: await publicIdOf(deviceId), nickname: null };
      this.people.set(deviceId, p);
    }
    return p;
  }
  async player(deviceId: string) {
    return this.people.get(deviceId) ?? null;
  }
  async playerByPublicId(publicId: string) {
    for (const p of this.people.values()) if (p.publicId === publicId) return p;
    return null;
  }
  async players(deviceIds: string[]) {
    return deviceIds.map((d) => this.people.get(d)).filter((p): p is PollPlayer => !!p);
  }
  async setNickname(deviceId: string, nickname: string | null) {
    const p = await this.ensurePlayer(deviceId);
    p.nickname = nickname;
    return p;
  }
}

export class PgStore implements FilmPollStore {
  readonly persistent = true;
  private async db() {
    const { getDb } = await import("@/db/client");
    return getDb();
  }
  async vote(slug: string, deviceId: string, v: PollVote) {
    const { filmPolls } = await import("@/db/schema");
    const values = { filmSlug: slug, deviceId, kind: v.kind, value: v.value, updatedAt: new Date() };
    await (await this.db())
      .insert(filmPolls)
      .values(values)
      .onConflictDoUpdate({ target: [filmPolls.filmSlug, filmPolls.deviceId, filmPolls.kind], set: { value: v.value, updatedAt: values.updatedAt } });
  }
  async votes(slug: string) {
    const { filmPolls } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const rows = await (await this.db()).select({ kind: filmPolls.kind, value: filmPolls.value }).from(filmPolls).where(eq(filmPolls.filmSlug, slug)).limit(200_000);
    return rows as PollVote[];
  }
  async mine(slug: string, deviceId: string) {
    const { filmPolls } = await import("@/db/schema");
    const { and, eq } = await import("drizzle-orm");
    const rows = await (await this.db())
      .select({ kind: filmPolls.kind, value: filmPolls.value })
      .from(filmPolls)
      .where(and(eq(filmPolls.filmSlug, slug), eq(filmPolls.deviceId, deviceId)));
    return rows as PollVote[];
  }
  async callsOf(deviceId: string) {
    const { filmPolls } = await import("@/db/schema");
    const { and, eq } = await import("drizzle-orm");
    return (await this.db())
      .select({ slug: filmPolls.filmSlug, value: filmPolls.value })
      .from(filmPolls)
      .where(and(eq(filmPolls.deviceId, deviceId), eq(filmPolls.kind, "predict")))
      .limit(5_000);
  }
  async callsOn(slugs: string[]) {
    if (!slugs.length) return [];
    const { filmPolls } = await import("@/db/schema");
    const { and, eq, inArray } = await import("drizzle-orm");
    return (await this.db())
      .select({ slug: filmPolls.filmSlug, deviceId: filmPolls.deviceId, value: filmPolls.value })
      .from(filmPolls)
      .where(and(inArray(filmPolls.filmSlug, slugs), eq(filmPolls.kind, "predict")))
      .limit(500_000);
  }
  async calledSlugs() {
    const { filmPolls } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const rows = await (await this.db()).selectDistinct({ slug: filmPolls.filmSlug }).from(filmPolls).where(eq(filmPolls.kind, "predict"));
    return rows.map((r) => r.slug);
  }
  async ensurePlayer(deviceId: string) {
    const { pollPlayers } = await import("@/db/schema");
    await (await this.db())
      .insert(pollPlayers)
      .values({ deviceId, publicId: await publicIdOf(deviceId) })
      .onConflictDoNothing({ target: pollPlayers.deviceId });
    return (await this.player(deviceId)) as PollPlayer;
  }
  async player(deviceId: string) {
    const { pollPlayers } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const [row] = await (await this.db())
      .select({ deviceId: pollPlayers.deviceId, publicId: pollPlayers.publicId, nickname: pollPlayers.nickname })
      .from(pollPlayers)
      .where(eq(pollPlayers.deviceId, deviceId));
    return row ?? null;
  }
  async playerByPublicId(publicId: string) {
    const { pollPlayers } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const [row] = await (await this.db())
      .select({ deviceId: pollPlayers.deviceId, publicId: pollPlayers.publicId, nickname: pollPlayers.nickname })
      .from(pollPlayers)
      .where(eq(pollPlayers.publicId, publicId));
    return row ?? null;
  }
  async players(deviceIds: string[]) {
    if (!deviceIds.length) return [];
    const { pollPlayers } = await import("@/db/schema");
    const { inArray } = await import("drizzle-orm");
    return (await this.db())
      .select({ deviceId: pollPlayers.deviceId, publicId: pollPlayers.publicId, nickname: pollPlayers.nickname })
      .from(pollPlayers)
      .where(inArray(pollPlayers.deviceId, deviceIds));
  }
  async setNickname(deviceId: string, nickname: string | null) {
    const { pollPlayers } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    await this.ensurePlayer(deviceId);
    await (await this.db()).update(pollPlayers).set({ nickname, updatedAt: new Date() }).where(eq(pollPlayers.deviceId, deviceId));
    return (await this.player(deviceId)) as PollPlayer;
  }
}

const g = globalThis as unknown as { __taPollStore?: FilmPollStore };

export function getFilmPollStore(): FilmPollStore {
  if (!g.__taPollStore) g.__taPollStore = serverEnv().DATABASE_URL ? new PgStore() : new MemoryStore();
  return g.__taPollStore;
}
