"use client";

import "@/components/game/game.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ShareButton } from "@/components/share/share-button";
import { CALLS, CALL_LABEL, callsLine } from "@/lib/poll-game";
import type { PollResults, Prediction } from "@/lib/polls-shared";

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

export interface MeSummary {
  persistent: boolean;
  me: { publicId: string | null; nickname: string | null; record: { settled: number; right: number; pending: number; points: number; streak: number; best: number } };
}
/** This browser's record ("3/4 calls right"), shared by every poll on the page. */
let meP: Promise<MeSummary | null> | null = null;
export const loadMe = (fresh = false) => {
  if (!meP || fresh)
    meP = fetch("/api/calls?part=me", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<MeSummary>) : null))
      .catch(() => null);
  return meP;
};

const PRED_C: Record<Prediction, string> = { blockbuster: "var(--r-bb)", hit: "var(--r-h)", average: "var(--r-a)", flop: "var(--r-f)" };
const share = (n: number, total: number) => (total ? n / total : 0);
const pctS = (n: number, total: number) => `${Math.round(share(n, total) * 100)}%`;
const count = (n: number, one: string) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : `${one}s`}`;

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

/** "3/4 calls right · 2 in a row", with the note when votes live only in this server's memory. */
export function CallsLine({ me, compact = false }: { me: MeSummary | null; compact?: boolean }) {
  if (!me) return null;
  const r = me.me.record;
  return (
    <p className="cg-line" aria-live="polite">
      <b>{callsLine(r)}</b>
      {r.settled && r.streak > 1 ? <span> · {r.streak} in a row</span> : null}
      {r.settled ? <span> · {r.points} points</span> : null}
      {!compact ? (
        <>
          {" "}
          <Link href="/calls">Callers&rsquo; table →</Link>
        </>
      ) : null}
      {!me.persistent ? <span className="cg-temp"> Practice round. Calls reset when the server restarts.</span> : null}
    </p>
  );
}

/**
 * "What's your call?" Before release: call the result (Flop, Average, Hit or Blockbuster). After release: rate it
 * out of five (the calls stay visible). One vote per browser; the split shows the moment you vote, from the very
 * first vote, with your own pick marked. Once the verdict lands, a right call scores on the callers' table.
 */
export function Poll({ slug, released, title, level = 4 }: { slug: string; released: boolean; title: string; /** Heading level in the page outline (3 on the film page, under its h2s). */ level?: 3 | 4 }) {
  const H = level === 3 ? "h3" : "h4";
  const [data, setData] = useState<PollResults | null>(() => cache.get(slug) ?? null);
  const [err, setErr] = useState<string | null>(null);
  const [hover, setHover] = useState(0);
  const [me, setMe] = useState<MeSummary | null>(null);

  useEffect(() => {
    let live = true;
    if (!cache.has(slug)) load(slug).then((d) => live && d && setData(d));
    loadMe().then((m) => live && setMe(m));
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
      if (!r.ok || !j) throw new Error(j?.error ?? "Vote didn’t go through. Try again?");
      cache.set(slug, j as PollResults);
      setData(j as PollResults);
      if (kind === "predict") loadMe(true).then(setMe);
    } catch (e) {
      cache.set(slug, before);
      setData(before);
      setErr(e instanceof Error ? e.message : "Vote didn’t go through. Try again?");
    }
  };

  const p = data?.predict;
  const showPred = !!data && (released || !!data.mine.predict);
  const predBars = (
    <div className="poll-opts" role={released ? "list" : "group"} aria-label={released ? "What people called" : `Call the result of ${title}`}>
      {CALLS.map((k) => {
        const n = p?.counts[k] ?? 0;
        const mine = data?.mine.predict === k;
        const style = { "--p": showPred ? share(n, p?.total ?? 0) : 0, "--c": PRED_C[k] } as React.CSSProperties;
        const fig = showPred ? <span className="pc">{pctS(n, p?.total ?? 0)}</span> : null;
        return released ? (
          <div key={k} className="poll-opt" role="listitem" style={style} data-mine={mine || undefined}>
            <span className="fill" aria-hidden />
            <b>{CALL_LABEL[k]}</b>
            {fig}
            {mine ? <span className="cg-you">Your call</span> : null}
          </div>
        ) : (
          <button key={k} type="button" className="poll-opt" style={style} aria-pressed={mine} disabled={!data} onClick={() => vote("predict", k)}>
            <span className="fill" aria-hidden />
            <b>{CALL_LABEL[k]}</b>
            {fig}
            {mine ? <span className="cg-you">Your call</span> : null}
          </button>
        );
      })}
    </div>
  );

  const r = data?.rate;
  const myRate = data?.mine.rate ?? 0;
  const lit = hover || myRate;
  const shareBtn =
    p && p.total && (data?.mine.predict || released) ? (
      <ShareButton kind="poll" params={{ f: slug }} label="Share the split" title={`${title}. Hit or flop?`} text={`How fans are calling ${title}. What’s your call?`} />
    ) : null;

  return (
    <div className="poll" aria-busy={!data}>
      <H className="disp">What&rsquo;s your call?</H>
      {!released ? (
        <>
          <p className="q">Hit or flop? Call {title} before it opens. Get it right and it counts on the callers&rsquo; table once the verdict lands. Changed your mind? Switch any time before release.</p>
          {predBars}
          <div className="poll-foot" aria-live="polite">
            <span>{data ? (p!.total ? `${count(p!.total, "call")} so far.` : "No calls yet. Be the first one ra.") : "Loading votes"}</span>
            {data?.mine.predict ? <span>Your call: {CALL_LABEL[data.mine.predict]}. Locked in till Friday, unless you switch.</span> : null}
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
          {data && myRate > 0 && r && r.total ? (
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
            <span>{data ? (r!.total ? `${count(r!.total, "rating")}${r!.avg != null ? `, averaging ${r!.avg.toFixed(1)} out of 5` : ""}` : "No ratings yet. Watched it? Rate first.") : "Loading votes"}</span>
            {myRate ? <span>You gave it {myRate} out of 5</span> : null}
          </div>
          {p && p.total ? (
            <>
              <p className="poll-sub">What fans called before release</p>
              {predBars}
              <div className="poll-foot">
                <span>{count(p.total, "call")}</span>
              </div>
            </>
          ) : null}
        </>
      )}
      {data?.mine.predict || shareBtn ? (
        <div className="cg-after">
          {data?.mine.predict ? <CallsLine me={me} /> : null}
          {shareBtn}
        </div>
      ) : null}
      {err ? (
        <p className="poll-err" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
}
