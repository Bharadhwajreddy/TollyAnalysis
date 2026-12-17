"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import "./top-three.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { initials } from "@/components/home2/util";

export interface FanHero {
  s: string;
  n: string;
  img: string | null;
}
type Picks = [string, string, string];
interface Row {
  slug: string;
  points: number;
  first: number;
  second: number;
  third: number;
}
export interface FanData {
  voted: boolean;
  voters: number | null;
  results: Row[];
  mine: Picks | null;
  persistent: boolean;
}

const PLACES = ["1st", "2nd", "3rd"] as const;

/** Shared by the home card and /heroes, so one vote shows up on both without a second fetch. */
let loadP: Promise<FanData | null> | null = null;
const load = (fresh = false) => {
  if (!loadP || fresh)
    loadP = fetch("/api/user-ranking", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<FanData>) : null))
      .catch(() => null);
  return loadP;
};

function Face({ h, size }: { h: FanHero | undefined; size: number }) {
  if (!h) return <span className="ft-face ft-empty" style={{ width: size, height: size }} aria-hidden />;
  return h.img ? <img className="ft-face" src={h.img} alt="" width={size} height={size} loading="lazy" decoding="async" /> : <span className="ft-face ft-mono" style={{ width: size, height: size }} aria-hidden>{initials(h.n)}</span>;
}

/**
 * "Your top 3": every browser picks three ranked heroes (3, 2 and 1 points), and the fans' pick shows up once
 * you have voted. compact is the home card: the form plus the top five.
 */
export function TopThree({ heroes, compact = false }: { heroes: FanHero[]; compact?: boolean }) {
  const by = useMemo(() => new Map(heroes.map((h) => [h.s, h])), [heroes]);
  const sorted = useMemo(() => [...heroes].sort((a, b) => a.n.localeCompare(b.n)), [heroes]);
  const [picks, setPicks] = useState<Picks>(["", "", ""]);
  const [data, setData] = useState<FanData | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [off, setOff] = useState(false);

  useEffect(() => {
    let live = true;
    load().then((d) => {
      if (!live) return;
      if (!d) return setOff(true);
      setData(d);
      if (d.mine) setPicks(d.mine);
    });
    return () => {
      live = false;
    };
  }, []);

  if (off) return null;
  const ready = picks.every(Boolean) && new Set(picks).size === 3;
  const showForm = !data?.voted || editing;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/user-ranking", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ picks }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) throw new Error(j?.error ?? "Vote didn’t go through. One more try?");
      loadP = Promise.resolve(j as FanData);
      setData(j as FanData);
      setEditing(false);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Vote didn’t go through. One more try?");
    } finally {
      setBusy(false);
    }
  };

  const rows = (data?.results ?? []).filter((r) => by.has(r.slug)).slice(0, compact ? 5 : 10);
  const top = rows[0]?.points ?? 1;
  const id = compact ? "fans-home" : "fans-pick";

  return (
    <section className={`card sec ft${compact ? " ft-compact" : ""}`} id={id} aria-labelledby={`${id}-h`} data-testid="top-three">
      <div className="sec-head">
        <div>
          <span className="kicker">Fans&rsquo; pick</span>
          <h2 id={`${id}-h`} className="disp">
            Your top 3
          </h2>
          <p>{data?.voted ? "Your three are locked in. Here’s what the crowd says." : "Who are your top three? Pick them and see what the crowd says."}</p>
        </div>
        {compact ? (
          <Link className="cmp" href="/heroes#fans-pick" style={{ margin: 0 }}>
            Full fans&rsquo; pick →
          </Link>
        ) : null}
      </div>

      <div className="ft-body">
        {showForm ? (
          <form className="ft-form" onSubmit={submit} aria-label="Your top 3 heroes">
            {PLACES.map((place, i) => (
              <label key={place} className="ft-slot">
                <span className="ft-place">{place}</span>
                <Face h={by.get(picks[i])} size={36} />
                <select
                  value={picks[i]}
                  onChange={(e) => setPicks((p) => p.map((v, j) => (j === i ? e.target.value : v)) as Picks)}
                  aria-label={`${place} pick`}
                  disabled={!data}
                >
                  <option value="">Pick a hero…</option>
                  {sorted.map((h) => (
                    <option key={h.s} value={h.s} disabled={picks.includes(h.s) && picks[i] !== h.s}>
                      {h.n}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button type="submit" className="pbtn pri ft-go" disabled={!ready || busy || !data}>
              {busy ? "Locking…" : data?.voted ? "Update my top 3" : "Lock my top 3"}
            </button>
            {err ? (
              <p className="ft-err" role="alert">
                {err}
              </p>
            ) : null}
          </form>
        ) : (
          <div className="ft-mine">
            <ol aria-label="Your top 3">
              {(data?.mine ?? []).map((s, i) => (
                <li key={s}>
                  <span className="ft-place">{PLACES[i]}</span>
                  <Face h={by.get(s)} size={32} />
                  <b>{by.get(s)?.n ?? s}</b>
                </li>
              ))}
            </ol>
            <button type="button" className="pbtn ft-edit" onClick={() => setEditing(true)}>
              Change my picks
            </button>
          </div>
        )}

        {data?.voted ? (
          <div className="ft-res" role="status">
            <p className="ft-count">
              {data.voters === 1 ? "1 fan has voted. That’s you." : `${data.voters} fans have voted.`} 1st gets 3 points, 2nd gets 2, 3rd gets 1.
            </p>
            <ol className="ft-bars" aria-label="Fans’ pick">
              {rows.map((r, i) => {
                const h = by.get(r.slug)!;
                const mine = data.mine?.includes(r.slug);
                return (
                  <li key={r.slug} data-mine={mine || undefined}>
                    <span className="ft-rank">{i + 1}</span>
                    <Face h={h} size={28} />
                    <span className="ft-name">
                      <Link href={`/hero/${h.s}`}>{h.n}</Link>
                      <span className="ft-bar" aria-hidden>
                        <i style={{ width: `${Math.max(4, (r.points / top) * 100)}%` }} />
                      </span>
                    </span>
                    <b className="ft-pts">
                      {r.points}
                      <small> pts</small>
                    </b>
                  </li>
                );
              })}
            </ol>
            {!data.persistent ? <p className="ft-temp">Practice round: this server keeps votes in memory, so they reset when it restarts.</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
