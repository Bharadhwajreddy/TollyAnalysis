"use client";

import { useEffect, useState } from "react";
import { POLL_MIN_SHARE, PREDICTIONS, type PollResults, type Prediction } from "@/lib/polls-shared";

const cache = new Map<string, PollResults>();
const inflight = new Map<string, Promise<PollResults | null>>();
const load = (slug: string) => {
  if (!inflight.has(slug))
    inflight.set(
      slug,
      fetch(`/api/poll/${slug}`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<PollResults>) : null))
        .then((d) => {
          if (d) cache.set(slug, d);
          else inflight.delete(slug);
          return d;
        })
        .catch(() => {
          inflight.delete(slug);
          return null;
        }),
    );
  return inflight.get(slug)!;
};

const PRED_C: Record<Prediction, string> = { blockbuster: "var(--r-bb)", hit: "var(--r-h)", average: "var(--r-a)", flop: "var(--r-f)" };
const LABEL: Record<Prediction, string> = { blockbuster: "Blockbuster", hit: "Hit", average: "Average", flop: "Flop" };
const share = (n: number, total: number) => (total ? n / total : 0);
const pctS = (n: number, total: number) => `${Math.round(share(n, total) * 100)}%`;
const count = (n: number, one: string) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : `${one}s`}`;
/** Shares only mean something once enough people have voted: below POLL_MIN_SHARE we show counts. */
const enough = (total: number) => total >= POLL_MIN_SHARE;
/** Below POLL_MIN_SHARE votes the bars show counts; this says when percentages take over. */
const EARLY = `Percentages kick in once ${POLL_MIN_SHARE} people have called it.`;
const EARLY_R = `Percentages kick in once ${POLL_MIN_SHARE} people have rated it.`;

/** Apply a vote locally (optimistic): move this device's vote from its old value to the new one. */
function applyVote(d: PollResults, kind: "predict" | "rate", value: string): PollResults {
  const next: PollResults = structuredClone(d);
  const box = kind === "predict" ? next.predict : next.rate;
  const old = kind === "predict" ? d.mine.predict : d.mine.rate != null ? String(d.mine.rate) : undefined;
  const counts = box.counts as Record<string, number>;
  if (old) counts[old] = Math.max(0, (counts[old] ?? 0) - 1);
  else box.total += 1;
  counts[value] = (counts[value] ?? 0) + 1;
  if (kind === "predict") next.mine.predict = value as Prediction;
  else {
    next.mine.rate = Number(value);
    const sum = Object.entries(next.rate.counts).reduce((a, [k, n]) => a + Number(k) * n, 0);
    next.rate.avg = next.rate.total ? sum / next.rate.total : null;
  }
  return next;
}

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z" fill="currentColor" />
  </svg>
);

/**
 * "What's your call?" Before release: predict the result. After release: rate it out of five (the predictions
 * stay visible). One vote per device; results appear as bars once you have voted, with your own vote marked.
 */
export function Poll({ slug, released, title }: { slug: string; released: boolean; title: string }) {
  const [data, setData] = useState<PollResults | null>(() => cache.get(slug) ?? null);
  const [err, setErr] = useState<string | null>(null);
  const [hover, setHover] = useState(0);

  useEffect(() => {
    if (cache.has(slug)) return;
    let live = true;
    load(slug).then((d) => live && d && setData(d));
    return () => {
      live = false;
    };
  }, [slug]);

  const vote = async (kind: "predict" | "rate", value: string) => {
    if (!data) return;
    const before = data;
    const optimistic = applyVote(data, kind, value);
    setData(optimistic);
    cache.set(slug, optimistic);
    setErr(null);
    try {
      const r = await fetch(`/api/poll/${slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, value: kind === "rate" ? Number(value) : value }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) throw new Error(j?.error ?? "Your vote didn’t go through. Try once more?");
      cache.set(slug, j as PollResults);
      setData(j as PollResults);
    } catch (e) {
      cache.set(slug, before);
      setData(before);
      setErr(e instanceof Error ? e.message : "Your vote didn’t go through. Try once more?");
    }
  };

  const p = data?.predict;
  const showPred = !!data && (released || !!data.mine.predict);
  const predShares = showPred && enough(p?.total ?? 0);
  const predFig = (n: number) => (predShares ? pctS(n, p?.total ?? 0) : String(n));
  const predBars = (
    <div className="poll-opts" role={released ? "list" : "group"} aria-label={released ? "What people predicted" : `Predict the result of ${title}`}>
      {PREDICTIONS.map((k) => {
        const n = p?.counts[k] ?? 0;
        const mine = data?.mine.predict === k;
        const style = { "--p": predShares ? share(n, p?.total ?? 0) : 0, "--c": PRED_C[k] } as React.CSSProperties;
        return released ? (
          <div key={k} className="poll-opt" role="listitem" style={style} aria-pressed={undefined} data-mine={mine || undefined}>
            <span className="fill" aria-hidden />
            <b>
              {LABEL[k]}
              {mine ? " (you)" : ""}
            </b>
            <span className={predShares ? "pc" : "pc cnt"}>{predFig(n)}</span>
          </div>
        ) : (
          <button key={k} type="button" className="poll-opt" style={style} aria-pressed={mine} disabled={!data} onClick={() => vote("predict", k)}>
            <span className="fill" aria-hidden />
            <b>{LABEL[k]}</b>
            {showPred ? <span className={predShares ? "pc" : "pc cnt"}>{predFig(n)}</span> : null}
          </button>
        );
      })}
    </div>
  );

  const r = data?.rate;
  const myRate = data?.mine.rate ?? 0;
  const lit = hover || myRate;

  return (
    <div className="poll" aria-busy={!data}>
      <h4 className="disp">What&rsquo;s your call?</h4>
      {!released ? (
        <>
          <p className="q">Blockbuster, hit, average or flop: where does {title} land? Put your name down. You can change your mind any time before release.</p>
          {predBars}
          <div className="poll-foot" aria-live="polite">
            <span>{data ? (p!.total ? `${count(p!.total, "call")} so far.${enough(p!.total) ? "" : ` ${EARLY}`}` : "No calls yet. Go first, and be the one who called it.") : "Loading the votes…"}</span>
            {data?.mine.predict ? <span>Your call: {LABEL[data.mine.predict]}. Changed your mind? Pick another.</span> : null}
          </div>
        </>
      ) : (
        <>
          <p className="q">Watched it? Give {title} your stars out of five. Second viewing changed your mind? Re-rate any time.</p>
          <div className="stars" role="group" aria-label={`Rate ${title}`} onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} type="button" className={v <= lit ? "on" : undefined} aria-label={`${v} out of 5`} aria-pressed={myRate === v} disabled={!data} onMouseEnter={() => setHover(v)} onFocus={() => setHover(v)} onBlur={() => setHover(0)} onClick={() => vote("rate", String(v))}>
                <Star />
              </button>
            ))}
          </div>
          {data && myRate > 0 && r && enough(r.total) ? (
            <div className="rate-bars" aria-label="Ratings so far">
              {[5, 4, 3, 2, 1].map((v) => {
                const n = r.counts[String(v) as keyof typeof r.counts] ?? 0;
                return (
                  <div key={v} className={myRate === v ? "mine" : undefined}>
                    <span>{v}★</span>
                    <span className="bt">
                      <i style={{ "--p": share(n, r.total) } as React.CSSProperties} />
                    </span>
                    <em>{pctS(n, r.total)}</em>
                  </div>
                );
              })}
            </div>
          ) : null}
          <div className="poll-foot" aria-live="polite">
            <span>{data ? (r!.total ? `${count(r!.total, "rating")}${enough(r!.total) ? (r!.avg != null ? `, averaging ${r!.avg.toFixed(1)} out of 5` : "") : ` so far. ${EARLY_R}`}` : "No ratings yet. Seen it? Start us off.") : "Loading the votes…"}</span>
            {myRate ? <span>You gave it {myRate} out of 5</span> : null}
          </div>
          {p && p.total ? (
            <>
              <p className="poll-sub">What people predicted before it opened</p>
              {predBars}
              <div className="poll-foot">
                <span>
                  {count(p.total, "call")}
                  {enough(p.total) ? "" : `. ${EARLY}`}
                </span>
              </div>
            </>
          ) : null}
        </>
      )}
      {err ? (
        <p className="poll-err" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
}
