"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { boardValues } from "@/components/directors/values";
import { BackToTop } from "@/components/home2/show-more";
import { NameBar } from "@/components/home2/leaderboard";
import { Seg } from "@/components/home2/seg";
import { DirFace } from "@/components/home2/tables";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, EASE, fadeSwap, initials, inr, motionOK, pct } from "@/components/home2/util";
import {
  DEFAULT_STATE,
  ERAS,
  FILMS,
  MAIN_SORTS,
  MORE_SORTS,
  RATES,
  SORTS,
  activeCount,
  filterRows,
  nowFrom,
  optionCounts,
  parseState,
  sortRows,
  stateQuery,
  type DBRow,
  type DBState,
  type DMainSort,
  type DSort,
} from "@/lib/director-board";
import type { Outcome } from "@/lib/ledger-types";
import { rankWords } from "@/lib/rank";

/** Rows shown before "Show all" when nothing narrows the list. */
const FIRST = 20;

type Snap = { top: number; val: string | null; sub: string | null };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The directors table with its selection rule, filters, search and sorts. The view lives in the URL (pushState,
 * so back and forward step through it and a link opens the same view) and changes in place: no navigation, so no
 * whole-page transition. Ranks are always places in the full table.
 */
export function DirectorBoard({ rows, heroes, init, thisYear, min }: { rows: DBRow[]; heroes: { s: string; n: string; dirs: number }[]; init: DBState; thisYear: number; min: number }) {
  // The page is prerendered with the default view, so the URL's view is applied once hydrated. The URL also wins
  // when a page is restored from the router's cache (back from a director's page) with an older view than its address.
  const [s, setS] = useState(init);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLTableSectionElement>(null);
  const flip = useRef<{ rows: Map<string, Snap>; slots: string[] } | null>(null);
  const [ver, setVer] = useState(0);

  // Back / forward: the URL is the view.
  useEffect(() => {
    const fromUrl = parseState(new URLSearchParams(location.search));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is outside React; read it once on mount
    if (stateQuery(fromUrl) !== stateQuery(init)) setS(fromUrl);
    const on = () => {
      if (location.pathname !== "/directors") return;
      snapshot();
      setS(parseState(new URLSearchParams(location.search)));
      setVer((v) => v + 1);
    };
    addEventListener("popstate", on);
    // Marks the controls as live (the e2e tests wait for it before clicking).
    body.current?.closest("section")?.setAttribute("data-live", "");
    return () => removeEventListener("popstate", on);
    // Once, on mount: `init` is the prerendered default view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function snapshot() {
    const m = new Map<string, Snap>();
    body.current?.querySelectorAll<HTMLTableRowElement>("tr.r").forEach((tr) =>
      m.set(tr.dataset.s!, { top: tr.getBoundingClientRect().top, val: tr.querySelector(".scorev strong")?.innerHTML ?? null, sub: tr.querySelector(".vsub")?.innerHTML ?? null }),
    );
    flip.current = { rows: m, slots: [...(body.current?.querySelectorAll<HTMLElement>("tr.r td.pos .pn") ?? [])].map((x) => x.innerHTML) };
  }

  const commit = (patch: Partial<DBState>, how: "push" | "replace" = "push") => {
    const next = { ...s, ...patch };
    if (how === "push") snapshot();
    setS(next);
    setVer((v) => v + 1);
    const url = `${location.pathname}${stateQuery(next)}${location.hash}`;
    // Carry the router's own history state, so Next does not treat the new address as a navigation (on the
    // prerendered page that would re-render the page in a transition and play the whole-page view transition).
    if (how === "push") history.pushState(history.state, "", url);
    else history.replaceState(history.state, "", url);
  };
  const clearAll = () => commit({ ...DEFAULT_STATE, sort: s.sort });

  const shownAll = useMemo(() => {
    const keep = new Set(filterRows(rows, s, thisYear).map((d) => d.s));
    return sortRows(rows, s.sort).filter((x) => keep.has(x.d.s));
  }, [rows, s, thisYear]);
  const narrowed = activeCount(s) > 0;
  const list = narrowed || all ? shownAll : shownAll.slice(0, FIRST);
  const counts = useMemo(
    () => ({
      era: optionCounts(rows, s, thisYear, "era", ERAS),
      rate: optionCounts(rows, s, thisYear, "rate", RATES),
      films: optionCounts(rows, s, thisYear, "films", FILMS),
      bb: filterRows(rows, { ...s, bb: true }, thisYear).length,
    }),
    [rows, s, thisYear],
  );
  const heroName = (slug: string) => heroes.find((h) => h.s === slug)?.n ?? slug;
  const present = useMemo(() => [...new Set(list.flatMap((x) => x.d.last5.map((f) => f.o)))] as Outcome[], [list]);

  /* The right-hand figure follows the sort. */
  const VAL = useMemo(() => boardValues(rows, thisYear), [rows, thisYear]);
  const m = VAL[s.sort];

  /* FLIP: rows glide to their new places, the # column stays with the slot, the value cross-fades. */
  useLayoutEffect(() => {
    const snap = flip.current;
    flip.current = null;
    if (!snap || !body.current || !motionOK()) return;
    body.current.querySelectorAll<HTMLTableRowElement>("tr.r").forEach((tr, i) => {
      const b = snap.rows.get(tr.dataset.s!);
      const pos = tr.querySelector<HTMLElement>("td.pos .pn");
      const was = snap.slots[i];
      if (pos && was !== undefined && was !== pos.innerHTML) fadeSwap(pos, was);
      if (!b) {
        tr.querySelectorAll<HTMLElement>("td:not(.pos)").forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.base, delay: DUR.fast + Math.min(i, 10) * 20, easing: EASE, fill: "backwards" }));
        return;
      }
      const st = tr.querySelector<HTMLElement>(".scorev strong");
      if (st && b.val !== null && b.val !== st.innerHTML) fadeSwap(st, b.val);
      const sub = tr.querySelector<HTMLElement>(".vsub");
      if (sub && b.sub !== null && b.sub !== sub.innerHTML) fadeSwap(sub, b.sub);
      const dy = b.top - tr.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      tr.classList.add("flip", dy > 0 ? "up" : "down");
      const anims = [...tr.querySelectorAll<HTMLElement>("td:not(.pos)")].map((c) => c.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: DUR.slow, easing: EASE }));
      Promise.all(anims.map((a) => a.finished.catch(() => null))).then(() => tr.classList.remove("flip", "up", "down"));
    });
  }, [ver]);

  const sortLabel = SORTS.find((o) => o.k === s.sort)!.label;
  // The films chips sit outside the folded panel, so they don't count towards the button's badge.
  const nOn = activeCount(s) - (s.q.trim() ? 1 : 0) - (s.films ? 1 : 0);
  const mainSort = MAIN_SORTS.some((o) => o.k === s.sort);
  const chips: { k: string; label: string; off: Partial<DBState> }[] = [
    ...(s.q.trim() ? [{ k: "q", label: `“${s.q.trim()}”`, off: { q: "" } }] : []),
    ...(s.era ? [{ k: "era", label: s.era === "now" ? `Working now (a film since ${nowFrom(thisYear)})` : ERAS.find((o) => o.k === s.era)!.label, off: { era: "" as const } }] : []),
    ...(s.rate ? [{ k: "rate", label: `Hit rate ${RATES.find((o) => o.k === s.rate)!.label.toLowerCase()}`, off: { rate: "" as const } }] : []),
    ...(s.films ? [{ k: "films", label: `${FILMS.find((o) => o.k === s.films)!.label} films`, off: { films: "" as const } }] : []),
    ...(s.bb ? [{ k: "bb", label: "Has a blockbuster", off: { bb: false } }] : []),
    ...(s.hero ? [{ k: "hero", label: `With ${heroName(s.hero)}`, off: { hero: "" } }] : []),
  ];

  return (
    <section className="card sec dboard" id="ranked" aria-labelledby="dir-h">
      <div className="sec-head" style={{ paddingBottom: 12 }}>
        <div>
          <span className="kicker">The scorecard · {rows.length} ranked</span>
          <h2 id="dir-h" className="disp">
            {s.sort === "name" ? "A to Z" : s.sort === "idx" ? "Ranked by Director Index" : `Ranked by ${sortLabel.toLowerCase()}`}
          </h2>
          <p>
            Who&rsquo;s the real hit machine? Find the ones behind your hero&rsquo;s hits.
          </p>
        </div>
      </div>

      <div className="dcrit" id="dir-rule">
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 5h12M4 10h12M4 15h7" />
        </svg>
        <p>
          <b>To get in</b> a director needs {min} released Telugu films since 2000.
          <span className="dfine">
            {" "}
            Hit rate is hits ÷ released films. A film never reported, or gone straight to OTT, counts as a miss. Dubbed and still-running films don&rsquo;t count.{" "}
            <Link href="/methodology#director-index">How the Director Index works</Link>
          </span>
        </p>
      </div>

      <div className="ix-bar">
        <div className="dsorts">
          <Seg options={MAIN_SORTS} value={s.sort as DMainSort} onChange={(k) => commit({ sort: k })} radio label="Rank by" className="rankby" id="db-sort" />
          <span className="pick dmore" data-on={mainSort ? undefined : ""}>
            <label className="sr" htmlFor="db-more">
              More sorts
            </label>
            <select id="db-more" value={mainSort ? "" : s.sort} onChange={(e) => e.target.value && commit({ sort: e.target.value as DSort })}>
              <option value="" disabled>
                More
              </option>
              {MORE_SORTS.map((o) => (
                <option key={o.k} value={o.k}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
        </div>
        <label className="hfind">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" />
          </svg>
          <span className="sr">Find a director</span>
          <input type="search" value={s.q} onChange={(e) => commit({ q: e.target.value }, "replace")} placeholder="Find a director" autoComplete="off" spellCheck={false} />
          {s.q && (
            <button type="button" className="hclear" aria-label="Clear the search" onClick={() => commit({ q: "" })}>
              ×
            </button>
          )}
        </label>
      </div>

      <div className="dquick">
        <span className="dfl" aria-hidden>
          Films
        </span>
        <Seg options={FILMS.map((o) => ({ ...o, n: counts.films[o.k] }))} value={s.films} onChange={(k) => commit({ films: k })} radio label="Films directed" className="dseg" id="db-films" />
      </div>

      <div className="dfil">
        <button type="button" className="dfil-tg" aria-expanded={open} aria-controls="dfil-p" onClick={() => setOpen((o) => !o)}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M3 5h14M6 10h8M8.5 15h3" />
          </svg>
          Filters
          {nOn > 0 && (
            <em>
              {nOn}
              <span className="sr"> on</span>
            </em>
          )}
          <span className="chev" aria-hidden />
        </button>
        <div className="dfil-p" id="dfil-p" data-open={open || undefined}>
          <div className="dfg">
            <span className="dfl" aria-hidden>
              Career
            </span>
            <Seg options={ERAS.map((o) => ({ ...o, n: counts.era[o.k] }))} value={s.era} onChange={(k) => commit({ era: k })} radio label="Career" className="dseg" id="db-era" />
          </div>
          <div className="dfg">
            <span className="dfl" aria-hidden>
              Hit rate
            </span>
            <Seg options={RATES.map((o) => ({ ...o, n: counts.rate[o.k] }))} value={s.rate} onChange={(k) => commit({ rate: k })} radio label="Hit rate" className="dseg" id="db-rate" />
          </div>
          <div className="dfpair">
            <div className="dfg">
              <label className="dfl" htmlFor="db-hero">
                Worked with
              </label>
              <span className="pick dpick">
                <select id="db-hero" value={s.hero} onChange={(e) => commit({ hero: e.target.value })}>
                  <option value="">Any hero</option>
                  {heroes.map((h) => (
                    <option key={h.s} value={h.s}>
                      {h.n} ({h.dirs})
                    </option>
                  ))}
                </select>
              </span>
            </div>
            <div className="dfg">
              <button type="button" className="dtog" aria-pressed={s.bb} onClick={() => commit({ bb: !s.bb })}>
                <span className="box" aria-hidden />
                Has a blockbuster
                <em className="segn">
                  <span className="sr">, </span>
                  {counts.bb}
                </em>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="dstat">
        <p role="status" aria-live="polite" aria-atomic="true">
          Showing <b>{shownAll.length}</b> of {rows.length} directors
          {narrowed && shownAll.length ? <span className="dnote"> · places from the full table</span> : null}
          {s.sort === "name" ? <span className="dnote"> · # is his place on the Director Index</span> : null}
        </p>
        {chips.length > 0 && (
          <ul className="dchips" aria-label="Filters on">
            {chips.map((c) => (
              <li key={c.k}>
                <button type="button" onClick={() => commit(c.off)} aria-label={`Remove filter: ${c.label}`}>
                  {c.label}
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
            {chips.length > 1 && (
              <li>
                <button type="button" className="dclear" onClick={clearAll}>
                  Clear all
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="tblwrap">
        <table className="sc" id="dir-table" data-sort={s.sort} aria-describedby="dir-rule">
          <thead>
            <tr>
              <th title={s.sort === "name" ? "Place on the Director Index" : undefined}>#</th>
              <th className="l" aria-sort={s.sort === "name" ? "ascending" : undefined}>
                Director
              </th>
              <th className="hide-m c-films">Films</th>
              <th className="hide-m c-hits" title="Hits, super hits and blockbusters">
                Hits
              </th>
              <th className="hide-m hide-t c-rate">Hit %</th>
              <th className="hide-m c-gross">
                Box office<small>reported, worldwide</small>
              </th>
              <th className="hide-m hide-t">Biggest film</th>
              <th className="l5col">
                Last 5<small>newest on the right</small>
              </th>
              <th className="l hide-m hide-t hide-n">His regular heroes</th>
              <th aria-sort={s.sort === "name" ? undefined : "descending"}>{m.h}</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {!list.length && (
              <tr>
                <td colSpan={10} className="l empty">
                  <b>Nobody fits all of that, mama.</b> Drop a filter or two.
                  {s.q.trim() ? " Searching a name? “Puri” finds Puri Jagannadh." : ""}
                </td>
              </tr>
            )}
            {list.map(({ d, rank, tied }) => {
              const w = s.hero ? d.with.find(([h]) => h === s.hero) : null;
              return (
                  <tr key={d.s} className={`r${rank === 1 && s.sort !== "name" ? " top1" : ""}`} data-s={d.s}>
                    <td className="pos" title={tied ? `Tied ${rank}` : undefined}>
                      <span className="pn">{rank ?? "–"}</span>
                      <span className="sr">{rank ? ` (${rankWords(rank, tied)})` : " (not ranked on this)"}</span>
                    </td>
                    <td className="l">
                      <div className="who">
                        <DirFace d={d} />
                        <span>
                          <b>
                            <Link className="nmlink" href={`/director/${d.s}`}>
                              {d.n}
                            </Link>
                          </b>
                          <small>
                            {d.first}–{d.last} · {plural(d.films, "film")}
                          </small>
                          <NameBar w={m.w(d)} />
                          {w ? (
                            <small className="dwith">
                              With {heroName(w[0])}: {plural(w[1], "film")}, {plural(w[2], "hit")}
                            </small>
                          ) : null}
                          <span className="l5m">
                            <Tickets list={d.last5} label="Last 5" />
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="hide-m c-films">
                      <span className="big">{d.films}</span>
                    </td>
                    <td className="hide-m c-hits">
                      <span className="big">{d.hits}</span>
                      <span className="sub">of {d.judged} films</span>
                    </td>
                    <td className="hide-m hide-t c-rate">
                      <span className="big">{pct(d.rate)}</span>
                    </td>
                    <td className="hide-m c-gross">
                      <span className="big">{d.grossN >= 3 ? inr(d.gross) : "–"}</span>
                      <span className="sub">{d.grossN >= 3 ? `from ${d.grossN} films` : "too few figures"}</span>
                    </td>
                    <td className="hide-m hide-t" style={{ whiteSpace: "normal", maxWidth: 180 }}>
                      {d.biggest ? (
                        <>
                          {d.biggest.s ? (
                            <Link href={`/film/${d.biggest.s}`} className="nmlink" style={{ fontWeight: 600 }}>
                              {d.biggest.t}
                            </Link>
                          ) : (
                            <span style={{ fontWeight: 600 }}>{d.biggest.t}</span>
                          )}
                          <span className="sub">
                            {d.biggest.y}
                            {d.biggest.g ? ` · ${inr(d.biggest.g)}` : ""}
                          </span>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="l5col">
                      <Tickets list={d.last5} label="Last 5" />
                    </td>
                    <td className="l hide-m hide-t hide-n hw">
                      <span className="hw-f">
                        {d.heroes.map((h) =>
                          h.img ? (
                            <img key={h.s} src={h.img} alt="" data-tip={h.n} loading="lazy" />
                          ) : (
                            <span key={h.s} className="mono rd" data-tip={h.n}>
                              {initials(h.n)}
                            </span>
                          ),
                        )}
                      </span>
                      <span className="sub">
                        {d.heroes.map((h, j) => (
                          <span key={h.s}>
                            {j > 0 && ", "}
                            <Link className="nmlink" href={`/hero/${h.s}`}>
                              {h.n}
                            </Link>
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="score valcol">
                      <div className="scorev">
                        <strong>
                          {m.n(d)}
                          {m.u(d) ? <small className="u">{m.u(d)}</small> : null}
                        </strong>
                      </div>
                      <span className="vsub">{m.sub(d)}</span>
                    </td>
                  </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <TicketKey present={present} />
      {!narrowed && shownAll.length > FIRST && !all && (
        <div className="more">
          <button
            type="button"
            className="morebtn"
            aria-expanded={false}
            aria-controls="dir-table"
            onClick={() => {
              snapshot();
              setAll(true);
              setVer((v) => v + 1);
            }}
          >
            <span className="arr" aria-hidden>
              ▾
            </span>
            <span className="t">{`Show all ${shownAll.length}`}</span>
          </button>
        </div>
      )}
      {!narrowed && shownAll.length > FIRST && all && (
        <BackToTop
          label={`Back to top ${FIRST}`}
          controls="dir-table"
          onClick={() => {
            setAll(false);
            const sec = body.current?.closest("section");
            requestAnimationFrame(() => {
              sec?.scrollIntoView({ block: "start", behavior: motionOK() ? "smooth" : "instant" });
              const h = sec?.querySelector<HTMLElement>("h2");
              if (h) {
                h.tabIndex = -1;
                h.focus({ preventScroll: true });
              }
            });
          }}
        />
      )}
    </section>
  );
}
