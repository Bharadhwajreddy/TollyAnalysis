import "server-only";
import { getHomeData } from "@/lib/home/data";
import { getLedger } from "@/lib/ledger";
import { pollFilms } from "@/lib/polls";
import { PREDICTIONS, type Prediction } from "@/lib/polls-shared";
import { collapseVerdict, generatePolls, leaderboard, scoreCalls, type Call, type CallRecord, type PollDef, type Standing } from "@/lib/poll-game";
import { getFilmPollStore, tallyPoll, type PollPlayer } from "@/lib/repositories/film-polls";

/** Today in India, where the films open. */
export const todayIST = (now = new Date()) => new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

const isPrediction = (v: string): v is Prediction => (PREDICTIONS as readonly string[]).includes(v);

/** The verdict a poll is settled against: the editor-checked verdict in the film data, collapsed to four calls. */
export async function verdictOf(slug: string): Promise<Prediction | null> {
  const f = (await getLedger()).bySlug.get(slug);
  return f ? collapseVerdict(f.verdict, f.outcome) : null;
}

async function verdictMap(slugs: string[]): Promise<Map<string, Prediction>> {
  const ledger = await getLedger();
  const m = new Map<string, Prediction>();
  for (const s of slugs) {
    const f = ledger.bySlug.get(s);
    const v = f ? collapseVerdict(f.verdict, f.outcome) : null;
    if (v) m.set(s, v);
  }
  return m;
}

export interface GamePoll extends PollDef {
  heroNames: { s: string; n: string; img: string | null }[];
  page: string | null;
  verdict: Prediction | null;
  total: number;
  counts: Record<Prediction, number>;
  mine: Prediction | null;
}

/** The polls for the next few Fridays (and the last few, closed), from the releases the Friday card uses. */
export async function gamePolls(today = todayIST()): Promise<(PollDef & { heroNames: GamePoll["heroNames"]; page: string | null })[]> {
  const { friday } = await getHomeData();
  const defs = generatePolls(
    friday.films.map((f) => ({ slug: f.key, title: f.t, date: f.d, kind: f.kind, heroes: f.heroes })),
    { today },
  );
  const page = new Map(friday.films.map((f) => [f.key, f.page]));
  return defs.map((d) => ({
    ...d,
    heroNames: d.heroes.map((s) => ({ s, n: friday.heroes[s]?.n ?? s, img: friday.heroes[s]?.img ?? null })),
    page: page.get(d.slug) ?? null,
  }));
}

/** One device's record: every call it has made, settled against the verdicts we have. */
export async function recordOf(deviceId: string | null): Promise<CallRecord> {
  if (!deviceId) return scoreCalls([], new Map());
  const store = getFilmPollStore();
  const dates = await pollFilms();
  const calls: Call[] = (await store.callsOf(deviceId)).filter((c) => isPrediction(c.value)).map((c) => ({ slug: c.slug, date: dates.get(c.slug) ?? null, value: c.value as Prediction }));
  return scoreCalls(calls, await verdictMap(calls.map((c) => c.slug)));
}

export interface TableRow extends Standing {
  rank: number;
}

let tableCache: { at: number; rows: TableRow[] } | null = null;

/** The callers' table: every device's settled calls, scored the same way. Cached for a minute. */
export async function callersTable(): Promise<TableRow[]> {
  if (tableCache && Date.now() - tableCache.at < 60_000) return tableCache.rows;
  const store = getFilmPollStore();
  const verdicts = await verdictMap(await store.calledSlugs());
  const dates = await pollFilms();
  const byDevice = new Map<string, Call[]>();
  for (const c of await store.callsOn([...verdicts.keys()])) {
    if (!isPrediction(c.value)) continue;
    byDevice.set(c.deviceId, [...(byDevice.get(c.deviceId) ?? []), { slug: c.slug, date: dates.get(c.slug) ?? null, value: c.value }]);
  }
  const players = new Map((await store.players([...byDevice.keys()])).map((p) => [p.deviceId, p]));
  const standings: Standing[] = [];
  for (const [deviceId, calls] of byDevice) {
    const r = scoreCalls(calls, verdicts);
    const p = players.get(deviceId) ?? (await store.ensurePlayer(deviceId));
    standings.push({ publicId: p.publicId, nickname: p.nickname, points: r.points, right: r.right, settled: r.settled, best: r.best });
  }
  const rows = leaderboard(standings, 20);
  tableCache = { at: Date.now(), rows };
  return rows;
}

/** Drop the cached table (after a nickname change, so the player sees it at once). */
export function forgetTable() {
  tableCache = null;
}

export interface MeState {
  publicId: string | null;
  nickname: string | null;
  record: Omit<CallRecord, "calls">;
}

export async function meState(deviceId: string | null): Promise<MeState> {
  const store = getFilmPollStore();
  const p: PollPlayer | null = deviceId ? await store.player(deviceId) : null;
  const { calls, ...record } = await recordOf(deviceId);
  void calls;
  return { publicId: p?.publicId ?? null, nickname: p?.nickname ?? null, record };
}

export interface GameState {
  today: string;
  persistent: boolean;
  polls: GamePoll[];
  me: MeState & { calls: (CallRecord["calls"][number] & { title: string })[] };
  table: TableRow[];
}

/** Everything the /calls page shows for one device. */
export async function gameState(deviceId: string | null): Promise<GameState> {
  const store = getFilmPollStore();
  const today = todayIST();
  const polls = await gamePolls(today);
  const withVotes = await Promise.all(
    polls.map(async (d): Promise<GamePoll> => {
      const [votes, mine, verdict] = await Promise.all([store.votes(d.slug), deviceId ? store.mine(d.slug, deviceId) : [], verdictOf(d.slug)]);
      const t = tallyPoll(d.slug, !d.open, votes, mine);
      return { ...d, verdict, total: t.predict.total, counts: t.predict.counts, mine: t.mine.predict ?? null };
    }),
  );
  const p = deviceId ? await store.player(deviceId) : null;
  const { calls, ...record } = await recordOf(deviceId);
  const ledger = await getLedger();
  const titles = new Map(polls.map((x) => [x.slug, x.title]));
  const named = calls.map((c) => ({ ...c, title: titles.get(c.slug) ?? ledger.bySlug.get(c.slug)?.title ?? c.slug }));
  return {
    today,
    persistent: store.persistent,
    polls: withVotes,
    me: { publicId: p?.publicId ?? null, nickname: p?.nickname ?? null, record, calls: named },
    table: await callersTable(),
  };
}
