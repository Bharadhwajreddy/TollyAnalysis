"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BudgetGross, type MoneyPoint } from "@/components/charts/budget-gross";
import { Face } from "@/components/home2/leaderboard";
import { Seg } from "@/components/home2/seg";
import { MoreButton, useShowMore } from "@/components/home2/show-more";
import { Tickets } from "@/components/home2/tickets";
import { EASE, motionOK, num, verdictOf } from "@/components/home2/util";
import type { HFilm } from "@/lib/home/types";

/** A film as the board needs it (short keys keep the payload small). */
export interface BoardFilm extends HFilm {
  s: string;
  b: number | null;
  sc: number | null;
  h: { s: string; n: string; img: string | null }[];
  d: string | null;
  ds: string | null;
  te: boolean;
}

type Tab = "loved" | "biggest" | "efficient" | "misses";
type Lang = "te" | "all";
type Decade = "all" | "2000s" | "2010s" | "2020s";
const TABS = [
  { k: "loved", label: "Most loved" },
  { k: "biggest", label: "Biggest" },
  { k: "efficient", label: "Most efficient" },
  { k: "misses", label: "Biggest misses" },
] as const;
const LANGS = [
  { k: "te", label: "Telugu originals" },
  { k: "all", label: "All languages" },
] as const;
const DECADES = [
  { k: "all", label: "All years" },
  { k: "2000s", label: "2000s" },
  { k: "2010s", label: "2010s" },
  { k: "2020s", label: "2020s" },
] as const;
const MIN_BUDGET = 10;
const pick = <T extends string>(v: string | null, ok: readonly { k: T }[], d: T): T => (v && ok.some((o) => o.k === v) ? (v as T) : d);
const mult = (x: number) => `${x >= 10 ? Math.round(x) : x.toFixed(1)}×`;

const INTRO: Record<Tab, string> = {
  loved: "Ranked by film score: how much audiences like a film, how many found it, and whether they still come back to it. Not by collections.",
  biggest: "The big numbers: reported worldwide gross, all languages.",
  efficient: `Gross divided by budget, for films that cost at least ₹${MIN_BUDGET} crore. Small budgets are reported loosely and give silly multiples, so they stay on the chart but not in this list.`,
  misses: "Films whose reported gross fell furthest short of their budget, in crore. A gross below budget is not always a loss: satellite, digital and dubbing rights are not counted.",
};

/**
 * The films board: budget against gross for every film with both figures, and the same films ranked four
 * ways in a scorecard. Language, decade and list live in the URL, so any view can be shared.
 */
export function FilmsBoard({ films }: { films: BoardFilm[] }) {
  const sp = useSearchParams();
  const [st, setSt] = useState(() => ({
    tab: pick<Tab>(sp.get("tab"), TABS, "loved"),
    lang: pick<Lang>(sp.get("lang"), LANGS, "te"),
    decade: pick<Decade>(sp.get("decade"), DECADES, "all"),
  }));
  const [hovered, setHovered] = useState<string | null>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const swapped = useRef(false);

  const commit = useCallback((patch: Partial<typeof st>) => {
    setSt((s) => {
      const n = { ...s, ...patch };
      const q = new URLSearchParams();
      if (n.tab !== "loved") q.set("tab", n.tab);
      if (n.lang !== "te") q.set("lang", n.lang);
      if (n.decade !== "all") q.set("decade", n.decade);
      const qs = q.toString();
      window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
      return n;
    });
  }, []);
  /* The table fades out, swaps, and its rows rise back in (as on the home page). */
  const update = (patch: Partial<typeof st>) => {
    const tb = body.current;
    if (!tb || !motionOK()) return commit(patch);
    tb.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-4px)" }], { duration: 110, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      swapped.current = true;
      commit(patch);
    };
  };
  useLayoutEffect(() => {
    const tb = body.current;
    if (!tb || !swapped.current) return;
    swapped.current = false;
    tb.getAnimations().forEach((a) => a.cancel());
    tb.querySelectorAll("tr").forEach((tr, i) => tr.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: Math.min(i, 12) * 30, easing: EASE, fill: "backwards" }));
  }, [st]);

  const pool = useMemo(() => films.filter((f) => (st.lang === "all" || f.te) && (st.decade === "all" || (f.y >= Number(st.decade.slice(0, 4)) && f.y < Number(st.decade.slice(0, 4)) + 10))), [films, st.lang, st.decade]);
  const money = useMemo(() => pool.filter((f) => f.g !== null && f.b !== null && f.g > 0 && f.b > 0), [pool]);
  const ranked = useMemo(() => {
    const g = (f: BoardFilm) => f.g as number;
    const b = (f: BoardFilm) => f.b as number;
    switch (st.tab) {
      case "loved":
        return pool.filter((f) => f.sc !== null).sort((x, y) => (y.sc as number) - (x.sc as number));
      case "biggest":
        return pool.filter((f) => f.g !== null).sort((x, y) => g(y) - g(x));
      case "efficient":
        return money.filter((f) => b(f) >= MIN_BUDGET).sort((x, y) => g(y) / b(y) - g(x) / b(x));
      case "misses":
        return money.filter((f) => g(f) < b(f)).sort((x, y) => b(y) - g(y) - (b(x) - g(x)));
    }
  }, [pool, money, st.tab]);
  const { n: shown, wrap, btn, toggle, label, expanded, show } = useShowMore(Math.min(ranked.length, 100), 10, 25);

  const points: MoneyPoint[] = useMemo(() => money.map((f) => ({ s: f.s, t: f.t, y: f.y, o: f.o, v: f.v, g: f.g as number, b: f.b as number, sc: f.sc, who: f.h.map((h) => h.n).join(", ") })), [money]);
  const emphasis = useMemo(() => {
    const inChart = new Set(points.map((p) => p.s));
    return ranked.filter((f) => inChart.has(f.s)).slice(0, 10).map((f) => f.s);
  }, [ranked, points]);
  const above = money.filter((f) => (f.g as number) >= (f.b as number)).length;
  const five = money.filter((f) => (f.g as number) >= 5 * (f.b as number)).length;
  const scope = `${st.lang === "te" ? "Telugu films" : "films in all languages"}${st.decade === "all" ? " since 2000" : ` of the ${st.decade}`}`;
  const valH = st.tab === "loved" ? "Film score" : st.tab === "biggest" ? "Gross" : st.tab === "efficient" ? "Multiple" : "Short by";
  const val = (f: BoardFilm) => (st.tab === "loved" ? (f.sc ?? 0).toFixed(1) : st.tab === "biggest" ? num(f.g) : st.tab === "efficient" ? mult((f.g as number) / (f.b as number)) : `−${num((f.b as number) - (f.g as number))}`);
  const valSub = st.tab === "loved" ? "out of 100" : st.tab === "efficient" ? "of budget" : "₹ crore";

  return (
    <>
      <div className="filters card">
        <Seg options={LANGS} value={st.lang} onChange={(k) => update({ lang: k })} label="Language" id="fb-lang" />
        <Seg options={DECADES} value={st.decade} onChange={(k) => update({ decade: k })} label="Decade" id="fb-dec" />
        <p>
          {pool.length.toLocaleString("en-IN")} films · {money.length.toLocaleString("en-IN")} with a reported budget and gross
        </p>
      </div>

      <section className="card sec" id="money" aria-labelledby="money-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Budget against gross</span>
            <h2 id="money-h" className="disp">
              What they cost, what they made
            </h2>
            <p>
              {money.length
                ? `Of ${money.length.toLocaleString("en-IN")} ${scope} with both figures reported, ${above.toLocaleString("en-IN")} grossed at least their budget and ${five.toLocaleString("en-IN")} made five times it or more. Both axes are log scales; the dashed lines are 2× and 5× budget, and the ringed films lead the list below.`
                : "No films in this selection have both a reported budget and gross."}
            </p>
          </div>
        </div>
        <div className="pad bgwrap">
          {money.length ? <BudgetGross points={points} emphasis={emphasis} hovered={hovered} onHover={setHovered} ariaLabel={`Budget against reported gross for ${money.length} ${scope}. ${above} grossed at least their budget.`} /> : <p className="muted">Try another decade or all languages.</p>}
        </div>
        <DotKey />
      </section>

      <section className="card sec" id="ranked" aria-labelledby="ranked-h">
        <div className="sec-head">
          <div>
            <span className="kicker">The lists</span>
            <h2 id="ranked-h" className="disp">
              {TABS.find((t) => t.k === st.tab)?.label}
            </h2>
            <p>{INTRO[st.tab]}</p>
          </div>
          <Seg options={TABS} value={st.tab} onChange={(k) => update({ tab: k })} radio label="List" className="rankby" id="fb-tab" />
        </div>
        <div className="tblwrap" ref={wrap}>
          <table className="sc" id="fb-table">
            <thead>
              <tr>
                <th>#</th>
                <th className="l">Film</th>
                <th className="l hide-m">Hero</th>
                <th className="l hide-m hide-t">Director</th>
                <th className="hide-t">Result</th>
                <th className="hide-m">
                  Gross<small>₹ crore</small>
                </th>
                <th className="hide-m hide-t">
                  Budget<small>₹ crore</small>
                </th>
                <th>
                  {valH}
                  <small className="hide-m">{valSub}</small>
                </th>
              </tr>
            </thead>
            <tbody ref={body}>
              {ranked.slice(0, shown).map((f, i) => (
                <tr key={`${st.tab}-${f.s}`} className={`r${i === 0 ? " top1" : ""}${hovered === f.s ? " hl" : ""}`} onMouseEnter={() => setHovered(f.g !== null && f.b !== null ? f.s : null)} onMouseLeave={() => setHovered(null)}>
                  <td className="pos">{i + 1}</td>
                  <td className="l">
                    <div className="who">
                      <Face h={f.h[0] ?? { n: f.t, img: null }} />
                      <span>
                        <b>
                          <Link className="nmlink" href={`/film/${f.s}`}>
                            {f.t}
                          </Link>
                        </b>
                        <small>
                          {f.y}
                          {f.h.length ? ` · ${f.h.map((h) => h.n).join(", ")}` : ""}
                        </small>
                        <span className="l5m">
                          <Tickets list={[f]} label="Result" />
                          <span className="sub">{verdictOf(f)}</span>
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="l hide-m">
                    {f.h.map((h, j) => (
                      <span key={h.s}>
                        {j > 0 && ", "}
                        <Link className="nmlink" href={`/hero/${h.s}`}>
                          {h.n}
                        </Link>
                      </span>
                    ))}
                  </td>
                  <td className="l hide-m hide-t">
                    {f.ds ? (
                      <Link className="nmlink" href={`/director/${f.ds}`}>
                        {f.d}
                      </Link>
                    ) : (
                      (f.d ?? "—")
                    )}
                  </td>
                  <td className="hide-t">
                    <span className="res">
                      <Tickets list={[f]} label="Result" />
                      {verdictOf(f)}
                    </span>
                  </td>
                  <td className="hide-m">
                    <span className="big">{num(f.g)}</span>
                  </td>
                  <td className="hide-m hide-t">
                    <span className="big">{num(f.b)}</span>
                    {f.b && f.g ? <span className="sub">{mult(f.g / f.b)} budget</span> : null}
                  </td>
                  <td className="score">
                    <div className="scorev">
                      {st.tab === "loved" ? (
                        <span className="track t-row">
                          <i style={{ "--w": `${f.sc ?? 0}%` } as React.CSSProperties} />
                        </span>
                      ) : null}
                      <strong style={{ fontSize: 24 }}>{val(f)}</strong>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ranked.length === 0 ? <p className="pad muted">No films match this selection.</p> : null}
        </div>
        <MoreButton btn={btn} show={show} expanded={expanded} label={label} toggle={toggle} controls="fb-table" />
      </section>
    </>
  );
}

/** Key to the chart's dots: filled for a hit, half for average, a ring for a flop (shape backs up colour). */
function DotKey() {
  const dot = (kind: "hit" | "avg" | "flop" | "open", c: string) => (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      {kind === "hit" ? <circle cx="7" cy="7" r="5.5" fill={c} /> : null}
      {kind === "avg" ? (
        <>
          <circle cx="7" cy="7" r="5" fill="var(--surface)" stroke={c} strokeWidth="1.3" />
          <path d="M2 7a5 5 0 0 0 10 0Z" fill={c} />
        </>
      ) : null}
      {kind === "flop" ? <circle cx="7" cy="7" r="5" fill="var(--surface)" stroke={c} strokeWidth="1.6" /> : null}
      {kind === "open" ? <circle cx="7" cy="7" r="5" fill="none" stroke={c} strokeWidth="1.3" strokeDasharray="2 1.5" /> : null}
    </svg>
  );
  return (
    <div className="key" aria-label="Key to the dots">
      <span>{dot("hit", "var(--r-h)")}Hit or blockbuster</span>
      <span>{dot("avg", "var(--r-a)")}Average</span>
      <span>{dot("flop", "var(--r-f)")}Flop or disaster</span>
      <span>{dot("open", "var(--r-u)")}Too early to call</span>
    </div>
  );
}
