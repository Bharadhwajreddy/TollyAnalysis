"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Face, Leaderboard } from "@/components/home2/leaderboard";
import { Tickets } from "@/components/home2/tickets";
import { DUR, EASE, inr, motionOK, pct } from "@/components/home2/util";
import { growMarks } from "@/components/scorecard/grow";
import { Innings } from "@/components/scorecard/innings";
import type { HHero } from "@/lib/home/types";
import type { OtherHero } from "@/lib/heroes/types";
import { heroNameMatches } from "@/lib/search";
import { andList } from "@/lib/voice";

const IND: Record<string, string> = { tamil: "Tamil", malayalam: "Malayalam", kannada: "Kannada", hindi: "Hindi" };

/** The heroes page: one search box over the ranked leaderboard and the two groups outside the ranking. */
export function HeroesBoard({ ranked, unranked, outside, asOf }: { ranked: HHero[]; unranked: OtherHero[]; outside: OtherHero[]; asOf: string }) {
  // The page is prerendered (no per-request work on the server), so a shared ?q= search is picked up after hydration.
  const [q, setQ] = useState("");
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is outside React; read it once on mount
    if (asked) setQ(asked.slice(0, 60));
  }, []);
  const onQ = (v: string) => {
    setQ(v);
    const u = new URL(location.href);
    if (v) u.searchParams.set("q", v);
    else u.searchParams.delete("q");
    history.replaceState(history.state, "", u);
  };
  const match = (h: { n: string; s: string }) => heroNameMatches(h.n, h.s, q);
  const un = unranked.filter(match);
  const out = outside.filter(match);
  const total = ranked.filter(match).length + un.length + out.length;
  // Stars from other industries who have cleared the hand check and are ranked like anyone else.
  const guests = ranked.filter((h) => h.ind !== "telugu");

  return (
    <>
      <Leaderboard
        heroes={ranked}
        asOf={asOf}
        all
        morph
        query={q}
        title="The ranking"
        intro={
          <>
            All {ranked.length} heroes. Who&rsquo;s the real boss?
          </>
        }
        tools={
          <label className="hfind">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 4 4" />
            </svg>
            <span className="sr">Find a hero</span>
            <input type="search" value={q} onChange={(e) => onQ(e.target.value)} placeholder="Find a hero" autoComplete="off" spellCheck={false} />
            {q && (
              <button type="button" className="hclear" aria-label="Clear the search" onClick={() => onQ("")}>
                ×
              </button>
            )}
          </label>
        }
      />
      {q && (
        <p className="hcount" role="status">
          {total ? `${total} ${total === 1 ? "hero matches" : "heroes match"} “${q}”.` : `No hero called “${q}”. Try part of the name, like NTR or Babu.`}
        </p>
      )}
      {(!q || un.length > 0) && (
        <OtherGroup
          id="not-ranked"
          kicker={`Telugu heroes · ${unranked.length}`}
          title="Not ranked yet"
          intro="Still in the waiting room. A few more scored films and they walk in."
          heroes={un}
        />
      )}
      {(!q || out.length > 0) && (
        <OtherGroup
          id="outside"
          kicker={`Tamil, Malayalam and Kannada · ${outside.length}`}
          title="Waiting on a hand check"
          intro={`Stars from next door with Telugu releases. Same rules, plus a hand check of their Telugu verdicts.${guests.length ? ` ${andList(guests.map((h) => h.n))} already made it into the ranking. These ones are still in the queue.` : ""}`}
          heroes={out}
        />
      )}
    </>
  );
}

function OtherGroup({ id, kicker, title, intro, heroes }: { id: string; kicker: string; title: string; intro: string; heroes: OtherHero[] }) {
  const [open, setOpen] = useState<string | null>(null);
  // The panel that is folding away (it stays in the table until its fold has played).
  const [closing, setClosing] = useState<string | null>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  useLayoutEffect(() => {
    if (!open || !body.current || !motionOK()) return;
    const w = body.current.querySelector<HTMLElement>(`tr.d[data-for="${open}"] .det-wrap`);
    if (!w) return;
    w.animate([{ height: "0px", opacity: 0 }, { height: `${w.offsetHeight}px`, opacity: 1 }], { duration: 320, easing: EASE });
    growMarks(w, 60);
  }, [open]);
  useLayoutEffect(() => {
    if (!closing || !body.current) return;
    const w = body.current.querySelector<HTMLElement>(`tr.d[data-closing="${closing}"] .det-wrap`);
    if (!w || !motionOK()) {
      setClosing(null);
      return;
    }
    w.firstElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.fast, easing: EASE, fill: "forwards" });
    const a = w.animate([{ height: `${w.offsetHeight}px` }, { height: "0px" }], { duration: DUR.base, easing: EASE, fill: "forwards" });
    a.onfinish = () => setClosing(null);
    return () => a.cancel();
  }, [closing]);
  const toggle = (s: string) => {
    if (open) setClosing(open);
    setOpen(open === s ? null : s);
  };
  const onRow = (e: MouseEvent, s: string) => !(e.target as HTMLElement).closest("a") && toggle(s);
  const onKey = (e: KeyboardEvent, s: string) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      toggle(s);
    }
  };
  return (
    <section className="card sec" id={id} aria-labelledby={`${id}-h`}>
      <div className="sec-head">
        <div>
          <span className="kicker">{kicker}</span>
          <h2 id={`${id}-h`} className="disp">
            {title}
          </h2>
          <p>{intro}</p>
        </div>
      </div>
      <div className="tblwrap">
        <table className="sc oth">
          <thead>
            <tr>
              <th className="l">Hero</th>
              <th className="hide-m">Films</th>
              <th className="hide-m">Hits</th>
              <th className="hide-m hide-t">Flops</th>
              <th className="hide-m">
                Box office<small>reported, worldwide</small>
              </th>
              <th className="l5col">
                Last 5<small>newest on the right</small>
              </th>
              <th>Hit %</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {heroes.map((h) => {
              const words = h.n.split(" ");
              const lastWord = words.pop();
              return (
                <Fragment key={h.s}>
                  <tr className="r" tabIndex={0} data-s={h.s} data-open={open === h.s ? "" : undefined} aria-label={`${h.n}: show every film and why he is not ranked`} onClick={(e) => onRow(e, h.s)} onKeyDown={(e) => onKey(e, h.s)}>
                    <td className="l">
                      <div className="who">
                        <Face h={h} />
                        <span>
                          <b>
                            <Link className="nmlink" href={`/hero/${h.s}`}>
                              {words.length ? `${words.join(" ")} ` : ""}
                              <span className="nw">{lastWord}</span>
                            </Link>
                            <button type="button" className="chev" tabIndex={-1} aria-expanded={open === h.s} aria-label={`${h.n}, every film and why he is not ranked`} />
                          </b>
                          <small>
                            {IND[h.ind] ? `${IND[h.ind]} · ` : ""}
                            {h.films} film{h.films === 1 ? "" : "s"} since {h.debut}
                          </small>
                          <span className="l5m">
                            <Tickets list={h.last5} label="Last 5" />
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="hide-m">
                      <span className="big">{h.films}</span>
                    </td>
                    <td className="hide-m">
                      <span className="big">{h.hits}</span>
                    </td>
                    <td className="hide-m hide-t">
                      <span className="big">{h.flops}</span>
                    </td>
                    <td className="hide-m">
                      <span className="big">{h.grossN ? inr(h.gross) : "–"}</span>
                      <span className="sub">{h.grossN ? `from ${h.grossN} film${h.grossN === 1 ? "" : "s"}` : "no figures"}</span>
                    </td>
                    <td className="l5col">
                      <Tickets list={h.last5} label="Last 5" />
                    </td>
                    <td className="score valcol">
                      <div className="scorev">
                        <strong>{h.judged ? pct(h.hits / h.judged) : "–"}</strong>
                      </div>
                      <span className="vsub">{h.judged ? `${h.hits} of ${h.judged}` : "no results"}</span>
                    </td>
                  </tr>
                  {(open === h.s || closing === h.s) && (
                    <tr className="d" data-for={open === h.s ? h.s : undefined} data-closing={open === h.s ? undefined : h.s}>
                      <td colSpan={7}>
                        <div className="det-wrap">
                          <div className="det">
                            <div>
                              <h4>{h.n}, film by film</h4>
                              <p className="hint">Debut to latest. Taller the bar, bigger the hit. Hollow bar means verdict pending.</p>
                              <Innings films={h.career} name={h.n} levels={false} />
                            </div>
                            <div>
                              <h4>Why he has no rank</h4>
                              <p className="why">{h.why}</p>
                              <Link className="hlink" href={`/hero/${h.s}`}>
                                Go to {h.n}&rsquo;s page →
                              </Link>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
