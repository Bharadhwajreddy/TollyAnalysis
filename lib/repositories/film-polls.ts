import "server-only";
import { serverEnv } from "@/lib/env";
import { PREDICTIONS, type PollResults, type Prediction } from "@/lib/polls-shared";

/**
 * One prediction (before release) and one rating (after release) per device and film.
 * Postgres (table film_polls) when DATABASE_URL is set; otherwise in memory, so votes do not survive a restart.
 */
export type PollKind = "predict" | "rate";
export interface PollVote {
  kind: PollKind;
  value: string;
}

export interface FilmPollStore {
  vote(slug: string, deviceId: string, v: PollVote): Promise<void>;
  votes(slug: string): Promise<PollVote[]>;
  mine(slug: string, deviceId: string): Promise<PollVote[]>;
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

class MemoryStore implements FilmPollStore {
  private rows = new Map<string, Map<string, string>>(); // `${slug}|${kind}` → device → value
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
}

class PgStore implements FilmPollStore {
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
}

const g = globalThis as unknown as { __taPollStore?: FilmPollStore };

export function getFilmPollStore(): FilmPollStore {
  if (!g.__taPollStore) g.__taPollStore = serverEnv().DATABASE_URL ? new PgStore() : new MemoryStore();
  return g.__taPollStore;
}
