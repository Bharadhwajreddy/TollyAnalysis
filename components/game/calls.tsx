"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import "./game.css";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ShareButton } from "@/components/share/share-button";
import { initials } from "@/components/home2/util";
import { CALLS, CALL_LABEL, POINTS_RIGHT, POINTS_STREAK, callsLine } from "@/lib/poll-game";
import { NICK_MAX, checkNickname } from "@/lib/nickname";
import type { GamePoll, GameState } from "@/lib/calls";
import type { Prediction } from "@/lib/polls-shared";

const PRED_C: Record<Prediction, string> = { blockbuster: "var(--r-bb)", hit: "var(--r-h)", average: "var(--r-a)", flop: "var(--r-f)" };
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const wdm = (iso: string) => toDate(iso).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const dm = (iso: string) => toDate(iso).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
const pct = (n: number, t: number) => (t ? `${Math.round((n / t) * 100)}%` : "0%");
const daysTo = (iso: string, today: string) => Math.round((toDate(iso).getTime() - toDate(today).getTime()) / 864e5);

function countdown(date: string, today: string): string {
  const d = daysTo(date, today);
  if (d <= 0) return "Releasing today";
  if (d === 1) return "Releasing tomorrow";
  return `${d} days to go`;
}

/** One poll on the game page: call it while it is open, then the split, your pick and (later) the verdict. */
function GameCard({ p, today, onVoted }: { p: GamePoll; today: string; onVoted: () => void }) {
  const [mine, setMine] = useState<Prediction | null>(p.mine);
  const [counts, setCounts] = useState(p.counts);
  const [total, setTotal] = useState(p.total);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = !!mine || !p.open;

  const vote = async (k: Prediction) => {
    if (!p.open || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/poll/${p.slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "predict", value: k }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) throw new Error(j?.error ?? "Call didn’t go through. Try again?");
      setMine(j.mine.predict ?? k);
      setCounts(j.predict.counts);
      setTotal(j.predict.total);
      onVoted();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Call didn’t go through. Try again?");
    } finally {
      setBusy(false);
    }
  };

  const status = p.verdict
    ? mine
      ? mine === p.verdict
        ? "You called it. Points on the board."
        : `Missed this one. It went ${CALL_LABEL[p.verdict]}.`
      : `Verdict is out. ${CALL_LABEL[p.verdict]}.`
    : p.open
      ? countdown(p.date, today)
      : "In theatres now. Verdict loading.";

  return (
    <article className={`cg-card${p.big ? " big" : ""}`} id={`poll-${p.slug}`} aria-labelledby={`h-${p.slug}`}>
      <header className="cg-head">
        <div className="cg-faces" aria-hidden>
          {p.heroNames.slice(0, 2).map((h) => (h.img ? <img key={h.s} src={h.img} alt="" width={40} height={40} loading="lazy" /> : <span key={h.s} className="mono">{initials(h.n)}</span>))}
        </div>
        <div className="cg-title">
          <h3 id={`h-${p.slug}`} className="disp">
            {p.page ? <Link href={`/film/${p.page}`}>{p.title}</Link> : p.title}
          </h3>
          <span>
            {wdm(p.date)}
            {p.heroNames.length ? ` · ${p.heroNames.map((h) => h.n).join(", ")}` : ""}
            {p.kind === "dubbed" ? " · dubbed" : ""}
          </span>
        </div>
        <span className={`cg-stat${p.verdict ? " done" : p.open ? "" : " wait"}`}>{status}</span>
      </header>
      <p className="cg-q">{p.question}</p>
      <div className="cg-opts" role={p.open ? "group" : "list"} aria-label={p.open ? `Call ${p.title}` : `How people called ${p.title}`}>
        {CALLS.map((k) => {
          const style = { "--p": shown && total ? counts[k] / total : 0, "--c": PRED_C[k] } as React.CSSProperties;
          const inner = (
            <>
              <span className="fill" aria-hidden />
              <b>{CALL_LABEL[k]}</b>
              {shown ? <span className="pc">{pct(counts[k], total)}</span> : null}
              {mine === k ? <span className="cg-you">Your call</span> : null}
              {p.verdict === k ? <span className="cg-v">Verdict</span> : null}
            </>
          );
          return p.open ? (
            <button key={k} type="button" className="cg-opt" style={style} aria-pressed={mine === k} disabled={busy} onClick={() => vote(k)}>
              {inner}
            </button>
          ) : (
            <div key={k} className="cg-opt" role="listitem" style={style} data-mine={mine === k || undefined}>
              {inner}
            </div>
          );
        })}
      </div>
      <div className="cg-foot">
        <span aria-live="polite">{total ? `${total.toLocaleString("en-IN")} ${total === 1 ? "call" : "calls"}${p.open ? " so far" : ""}` : p.open ? "No calls yet. Go first." : "Nobody called this one."}</span>
        {total && (mine || !p.open) ? <ShareButton kind="poll" params={{ f: p.slug }} label="Share the split" align="end" title={`${p.title}. Hit or flop?`} text={`How fans are calling ${p.title}. What’s your call?`} /> : null}
      </div>
      {err ? (
        <p className="poll-err" role="alert">
          {err}
        </p>
      ) : null}
    </article>
  );
}

function Nickname({ current, onSaved }: { current: string | null; onSaved: (n: string | null) => void }) {
  const [v, setV] = useState(current ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = v.trim();
    if (value) {
      const c = checkNickname(value);
      if (!c.ok) return setMsg({ ok: false, t: c.reason });
    }
    setBusy(true);
    try {
      const r = await fetch("/api/calls/nickname", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nickname: value || null }) });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error ?? "Couldn’t save that. Try again?");
      onSaved(j.nickname ?? null);
      setMsg({ ok: true, t: j.nickname ? `Saved. You’re “${j.nickname}” on the table.` : "Cleared. You’re anonymous on the table." });
    } catch (err) {
      setMsg({ ok: false, t: err instanceof Error ? err.message : "Couldn’t save that. Try again?" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="cg-nick" onSubmit={save}>
      <label htmlFor="cg-nick">Name on the table (optional)</label>
      <div>
        <input id="cg-nick" value={v} maxLength={NICK_MAX + 5} placeholder="e.g. FDFS Charan" autoComplete="off" spellCheck={false} onChange={(e) => setV(e.target.value)} aria-describedby="cg-nick-hint" />
        <button type="submit" disabled={busy}>
          Save
        </button>
      </div>
      <small id="cg-nick-hint" role={msg && !msg.ok ? "alert" : "status"} className={msg ? (msg.ok ? "ok" : "bad") : undefined}>
        {msg?.t ?? `A screen name, ${NICK_MAX} characters max. Leave it empty to stay anonymous.`}
      </small>
    </form>
  );
}

const fetchGame = async (): Promise<GameState> => {
  const r = await fetch("/api/calls", { cache: "no-store" });
  if (!r.ok) throw new Error("load failed");
  return r.json();
};

/** The callers' game: open polls, this browser's record and the callers' table. */
export function Calls() {
  const [s, setS] = useState<GameState | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    fetchGame().then(setS, () => setFailed(true));
  }, []);
  useEffect(() => {
    let live = true;
    fetchGame().then(
      (j) => live && setS(j),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  if (!s)
    return failed ? (
      <section className="card sec">
        <p className="pad muted">Couldn’t load the polls. Refresh once?</p>
      </section>
    ) : (
      // A placeholder in the shape of the first two cards, so the page does not jump when the polls arrive.
      <div className="cg cg-skel" aria-busy="true">
        <section className="card sec cg-me">
          <p className="pad muted">Loading polls</p>
          <span className="skel w40" />
          <span className="skel w70" />
        </section>
        <section className="card sec">
          <span className="skel w30" />
          <span className="skel w90" />
          <span className="skel w80" />
          <span className="skel w60" />
        </section>
      </div>
    );

  const open = s.polls.filter((p) => p.open);
  // Closed polls worth a look: the big ones and any that people called, newest first.
  const closed = s.polls
    .filter((p) => !p.open && (p.big || p.total > 0))
    .reverse()
    .slice(0, 6);
  const r = s.me.record;
  const weeks = [...new Set(open.map((p) => p.fri))];
  const nextWeek = (fri: string) => {
    const d = daysTo(fri, s.today);
    return d <= 6 ? "This Friday" : d <= 13 ? "Next Friday" : `Friday ${dm(fri)}`;
  };

  return (
    <div className="cg cg-in">
      <section className="card sec cg-me" aria-labelledby="cg-me-h">
        <div className="cg-score">
          <span className="kicker">Your calls</span>
          <h2 id="cg-me-h" className="disp">
            {r.settled ? (
              <>
                <strong>
                  {r.right}/{r.settled}
                </strong>{" "}
                right
              </>
            ) : r.pending ? (
              <>
                <strong>{r.pending}</strong> {r.pending === 1 ? "call" : "calls"} waiting
              </>
            ) : (
              "No calls yet"
            )}
          </h2>
          {/* Before the first call the heading already says "No calls yet": the line under it says what to do. */}
          {r.settled || r.pending ? (
            <p className="cg-sub" data-testid="calls-line">
              {callsLine(r)}
              {r.settled ? ` · ${r.points} points · best streak ${r.best}` : ""}
              {r.settled && r.pending ? ` · ${r.pending} still waiting on the verdict` : ""}
            </p>
          ) : (
            <p className="cg-sub" data-testid="calls-line">
              Pick a film below. Right call, points on the board.
            </p>
          )}
          {s.me.publicId && r.settled ? (
            <ShareButton kind="called" params={{ id: s.me.publicId }} label="Share my record" title="I called it" text={`${callsLine(r)} on the Tollywood Analysis callers’ table. Beat that.`} />
          ) : null}
        </div>
        <Nickname current={s.me.nickname} onSaved={load} />
        {!s.persistent ? (
          <p className="cg-temp" role="note">
            Practice round. Calls, scores and names reset when the server restarts.
          </p>
        ) : null}
      </section>

      <section className="card sec" aria-labelledby="cg-open-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Open for calls</span>
            <h2 id="cg-open-h" className="disp">
              Hit or flop? Call it before Friday
            </h2>
            <p>Calls close the day the film opens. No peeking at first day talk.</p>
          </div>
        </div>
        {open.length ? (
          weeks.map((fri) => (
            <div key={fri} className="cg-week">
              <h3 className="cg-wk">
                {nextWeek(fri)} <span>· {dm(fri)}</span>
              </h3>
              <div className="cg-grid">
                {open
                  .filter((p) => p.fri === fri)
                  .map((p) => (
                    <GameCard key={p.slug} p={p} today={s.today} onVoted={load} />
                  ))}
              </div>
            </div>
          ))
        ) : (
          <p className="pad muted">No release dates locked yet. Producers still playing the date game.</p>
        )}
      </section>

      {closed.length ? (
        <section className="card sec" aria-labelledby="cg-closed-h">
          <div className="sec-head">
            <div>
              <span className="kicker">Calls closed</span>
              <h2 id="cg-closed-h" className="disp">
                Waiting on the verdict
              </h2>
              <p>These are out. Verdict comes, points come.</p>
            </div>
          </div>
          <div className="cg-grid">
            {closed.map((p) => (
              <GameCard key={p.slug} p={p} today={s.today} onVoted={load} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="card sec" aria-labelledby="cg-table-h" id="table">
        <div className="sec-head">
          <div>
            <span className="kicker">Callers&rsquo; table</span>
            <h2 id="cg-table-h" className="disp">
              Who reads Friday best
            </h2>
            <p>
              {POINTS_RIGHT} points for a right call, {POINTS_STREAK} more each time it extends a streak. Super hit counts as Hit, above or below average as Average, disaster as Flop.
            </p>
          </div>
        </div>
        {s.table.length ? (
          <div className="cg-tablewrap">
            <table className="cg-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col" className="l">
                    Caller
                  </th>
                  <th scope="col">Right</th>
                  <th scope="col">Best run</th>
                  <th scope="col">Points</th>
                </tr>
              </thead>
              <tbody>
                {s.table.map((t) => {
                  const me = t.publicId === s.me.publicId;
                  return (
                    <tr key={t.publicId} className={me ? "me" : undefined}>
                      <td>{t.rank}</td>
                      <td className="l">
                        {t.nickname ?? `Caller ${t.publicId.slice(0, 4).toUpperCase()}`}
                        {me ? <span className="cg-you">You</span> : null}
                      </td>
                      <td>
                        {t.right}/{t.settled}
                      </td>
                      <td>{t.best}</td>
                      <td>
                        <b>{t.points}</b>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pad muted">Nobody on the board yet. Get calling ra.</p>
        )}
      </section>
    </div>
  );
}
