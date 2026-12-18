"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { Fragment, ViewTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { MoreButton, useRemembered, useShowMore } from "@/components/home2/show-more";
import { Seg } from "@/components/home2/seg";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, EASE, LV, coarse, fadeSwap, filmTip, initials, inr, motionOK, pct } from "@/components/home2/util";
import type { HHero, PartKey } from "@/lib/home/types";
import type { Outcome } from "@/lib/ledger-types";
import { competitionRank, rankWords } from "@/lib/rank";
import { heroNameMatches } from "@/lib/search";

type SortKey = "idx" | "gross" | "rate" | "hits" | "form";
const SORTS = [
  { k: "idx", label: "Tolly Index" },
  { k: "gross", label: "Box office" },
  { k: "rate", label: "Hit %" },
  { k: "hits", label: "Hits" },
  { k: "form", label: "Form" },
] as const;
const P5: [PartKey, string][] = [
  ["audience", "Audience"],
  ["boxoffice", "Box office"],
  ["recent", "Form"],
  ["fame", "Fame"],
  ["career", "Career"],
];

const rate = (h: HHero) => (h.judged ? h.hits / h.judged : 0);

export function Face({ h, className = "" }: { h: { n: string; img: string | null }; className?: string }) {
  return h.img ? <img src={h.img} alt="" width={40} height={40} loading="lazy" decoding="async" className={className} /> : <span className={`mono rd ${className}`}>{initials(h.n)}</span>;
}

/** The row's score bar: a thin line under the name, as long as the figure in the last column (0–100). */
export function NameBar({ w }: { w: number }) {
  return (
    <span className="nbar" aria-hidden>
      <i style={{ "--w": `${Math.max(0, Math.min(100, w))}%` } as React.CSSProperties} />
    </span>
  );
}

/** Folds a name for search ("N.T.R." finds "NTR"). */
export const foldName = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

type Snap = { top: number; val: string | null; sub: string | null; pos: string | null };

export function Leaderboard({
  heroes,
  asOf,
  all = false,
  query = "",
  morph = false,
  title = "The leaderboard",
  intro = (
    <>
      Your hero not on top? Change the sort and fight it out.
    </>
  ),
  tools,
}: {
  heroes: HHero[];
  asOf: string;
  /** Show every hero at once (the heroes page) instead of 5 → 10 → all. */
  all?: boolean;
  /** Search filter: rows keep their position in the full ranking. */
  query?: string;
  /** Faces carry a view-transition name so they morph into the hero page (only where each hero appears once). */
  morph?: boolean;
  title?: string;
  intro?: ReactNode;
  tools?: ReactNode;
}) {
  // Back from a hero's page finds the table sorted as it was left. On the heroes page the sort is also in the
  // address (?sort=rate), like /directors, so a shared link opens the same view.
  const [sort, setSortState] = useRemembered<SortKey>("ix-sort", "idx");
  const setSort = (k: SortKey) => {
    setSortState(k);
    if (!all) return;
    const u = new URL(location.href);
    if (k === "idx") u.searchParams.delete("sort");
    else u.searchParams.set("sort", k);
    history.replaceState(history.state, "", u);
  };
  useEffect(() => {
    if (!all) return;
    const k = new URLSearchParams(location.search).get("sort");
    if (k && k !== sort && SORTS.some((o) => o.k === k)) setSortState(k as SortKey);
    // Once, on mount (the page is prerendered with the default sort).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [open, setOpen] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [focusRow, setFocusRow] = useState(0);
  const { n: shown, wrap, btn, toggle: toggleMore, label: moreLabel, expanded, show, collapse, initial, full } = useShowMore(heroes.length, all ? heroes.length : 5, 10, all ? undefined : "ix");
  const body = useRef<HTMLTableSectionElement>(null);
  const flip = useRef<Map<string, Snap> | null>(null);
  const slots = useRef<string[]>([]);

  /* The right-hand figure for each way of ranking: the number with its unit, and a line under it. */
  const VAL = useMemo(() => {
    const maxGross = Math.max(...heroes.map((h) => h.gross));
    const maxHits = Math.max(...heroes.map((h) => h.hits));
    const v: Record<SortKey, { h: string; n: (h: HHero) => string; u: (h: HHero) => string; w: (h: HHero) => number; sub: (h: HHero) => string; rank: (h: HHero) => number | null }> = {
      idx: { h: "Score", n: (h) => h.idx.toFixed(1), u: () => "", w: (h) => h.idx, sub: () => "Tolly Index", rank: (h) => h.idx },
      gross: {
        h: "Box office",
        n: (h) => (h.grossN >= 3 ? `₹${Math.round(h.gross).toLocaleString("en-IN")}` : "–"),
        u: (h) => (h.grossN >= 3 ? " cr" : ""),
        w: (h) => (h.grossN >= 3 ? (h.gross / maxGross) * 100 : 0),
        sub: (h) => (h.grossN >= 3 ? `${h.grossN} films with a figure` : "too few figures"),
        rank: (h) => (h.grossN >= 3 ? Math.round(h.gross) : null),
      },
      rate: {
        h: "Hit %",
        n: (h) => pct(rate(h)),
        u: () => "",
        w: (h) => rate(h) * 100,
        sub: (h) => `${h.hits} of ${h.judged} films${h.judged < 8 ? " · too few to rank" : ""}`,
        rank: (h) => (h.judged >= 8 ? Math.round(rate(h) * 100) : null),
      },
      hits: { h: "Hits", n: (h) => String(h.hits), u: (h) => (h.hits === 1 ? " hit" : " hits"), w: (h) => (h.hits / maxHits) * 100, sub: (h) => `${h.bb} blockbuster${h.bb === 1 ? "" : "s"}`, rank: (h) => h.hits },
      form: {
        h: "Form",
        n: (h) => `${h.form}/${h.formN || 5}`,
        u: () => "",
        w: (h) => (h.formN ? (h.form / h.formN) * 100 : 0),
        sub: (h) => `hits in his last ${h.formN || 5}`,
        rank: (h) => (h.formN ? Math.round((h.form / h.formN) * 100) : null),
      },
    };
    return v;
  }, [heroes]);
  const m = VAL[sort];

  /* One rank per hero and way of ranking (lib/rank: ties share a number). By Tolly Index it is the site's rank. */
  const { sorted, rankOf } = useMemo(() => {
    const ranked =
      sort === "idx"
        ? heroes.map((h) => ({ item: h, rank: h.rank, tied: heroes.some((o) => o !== h && o.rank === h.rank) }))
        : competitionRank(heroes, VAL[sort].rank, { tie: (a, b) => a.rank - b.rank || a.n.localeCompare(b.n) });
    const seen = new Set(ranked.map((r) => r.item.s));
    const ranks = new Map(ranked.map((r) => [r.item.s, { rank: r.rank, tied: r.tied }]));
    return { sorted: [...ranked.map((r) => r.item), ...heroes.filter((h) => !seen.has(h.s))], rankOf: (h: HHero) => ranks.get(h.s) ?? null };
  }, [heroes, sort, VAL]);
  const q = foldName(query);
  const list = sorted.map((h, i) => ({ h, i, r: rankOf(h) })).filter((x) => (q ? heroNameMatches(x.h.n, x.h.s, query) : x.i < shown));
  const present = useMemo(() => [...new Set(list.flatMap((x) => x.h.last5.map((f) => f.o)))] as Outcome[], [list]);

  /*
   * Re-sort with FLIP. The # column stays put (its digits cross-fade in place); the hero and value cells glide on
   * an opaque background, rows moving up passing over rows moving down. The right-hand figure changes unit with the
   * sort, so it cross-fades (out fast, in a little slower) instead of counting through another unit.
   */
  const changeSort = (k: SortKey) => {
    const before = new Map<string, Snap>();
    body.current?.querySelectorAll<HTMLTableRowElement>("tr.r").forEach((tr) =>
      before.set(tr.dataset.s!, {
        top: tr.getBoundingClientRect().top,
        val: tr.querySelector(".scorev strong")?.innerHTML ?? null,
        sub: tr.querySelector(".vsub")?.innerHTML ?? null,
        pos: null,
      }),
    );
    // The # column belongs to the slot, not the hero: remember each slot's digits so they cross-fade in place.
    slots.current = [...(body.current?.querySelectorAll<HTMLElement>("tr.r td.pos .pn") ?? [])].map((x) => x.innerHTML);
    flip.current = before;
    setSort(k);
  };
  useLayoutEffect(() => {
    const before = flip.current;
    flip.current = null;
    if (!before || !body.current || !motionOK()) return;
    body.current.querySelectorAll<HTMLTableRowElement>("tr.r").forEach((tr, i) => {
      const b = before.get(tr.dataset.s!);
      const pos = tr.querySelector<HTMLElement>("td.pos .pn");
      const was = slots.current[i];
      if (pos && was !== undefined && was !== pos.innerHTML) fadeSwap(pos, was);
      if (!b) {
        // A hero joining the list fades in once the rows have made room (the # column stays put).
        tr.querySelectorAll<HTMLElement>("td:not(.pos)").forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.base, delay: DUR.fast + Math.min(i, 10) * 20, easing: EASE, fill: "backwards" }));
        return;
      }
      const st = tr.querySelector<HTMLElement>(".scorev strong");
      if (st && b.val !== null && b.val !== st.innerHTML) fadeSwap(st, b.val);
      const sub = tr.querySelector<HTMLElement>(".vsub");
      if (sub && b.sub !== null && b.sub !== sub.innerHTML) fadeSwap(sub, b.sub);
      tr.querySelectorAll<HTMLElement>(".nbar i").forEach((t) => t.animate([{ width: "0%" }, { width: getComputedStyle(t).width }], { duration: DUR.slow, easing: EASE }));
      const dy = b.top - tr.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      const cells = [...tr.querySelectorAll<HTMLElement>("td:not(.pos)")];
      tr.classList.add("flip", dy > 0 ? "up" : "down");
      const anims = cells.map((c) => c.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: DUR.slow, easing: EASE }));
      Promise.all(anims.map((a) => a.finished.catch(() => null))).then(() => tr.classList.remove("flip", "up", "down"));
    });
  }, [sort]);

  /* Expand / collapse a row: the panel height opens from 0 (the rows below move with it, never ahead), then the bars grow in. */
  useLayoutEffect(() => {
    if (!open || !body.current || !motionOK()) return;
    const d = body.current.querySelector<HTMLElement>(`tr.d[data-for="${open}"]`);
    const w = d?.querySelector<HTMLElement>(".det-wrap");
    if (!d || !w) return;
    const H = w.offsetHeight;
    w.animate([{ height: "0px" }, { height: `${H}px` }], { duration: DUR.base, easing: EASE });
    w.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.base, delay: DUR.fast / 2, easing: EASE, fill: "backwards" });
    const bars = [...w.querySelectorAll<HTMLElement>(".inn i")];
    bars.forEach((b, i) => b.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: DUR.base, delay: DUR.fast / 2 + (i / bars.length) * DUR.fast, easing: EASE, fill: "backwards" }));
    w.querySelectorAll<HTMLElement>(".part .track i").forEach((b, i) => b.animate([{ width: "0%" }, { width: getComputedStyle(b).width }], { duration: DUR.base, delay: DUR.fast + i * 30, easing: EASE, fill: "backwards" }));
    const t = setTimeout(() => {
      const r = d.getBoundingClientRect();
      const tr = d.previousElementSibling;
      // Clear of the page's scroll-padding-bottom (72px), so the panel's link is fully in view and focusing or
      // tapping it never nudges the page first.
      if (r.bottom > innerHeight - 76 && tr) {
        const hdr = document.querySelector(".site")?.getBoundingClientRect().bottom ?? 0;
        window.scrollBy({ top: Math.min(r.bottom - innerHeight + 84, tr.getBoundingClientRect().top - hdr - 8), behavior: "smooth" });
      }
    }, DUR.base + 40);
    return () => clearTimeout(t);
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
  }, [closing]);

  const toggle = (s: string) => {
    if (open && open !== s) setClosing(open);
    if (open === s) setClosing(s);
    setOpen(open === s ? null : s);
  };
  /* A row is one target. A tap anywhere on it (on touch screens the name too) opens its panel, and the panel holds
     the link to the hero's page. With a mouse the name is also a link. */
  const onRow = (e: MouseEvent, s: string) => {
    const a = (e.target as HTMLElement).closest("a");
    if (a && !(a.classList.contains("nmlink") && coarse())) return;
    if (a) e.preventDefault();
    toggle(s);
  };
  /* The rows are one tab stop (roving tabindex): ↑ ↓ Home End move between rows, Enter or Space opens one. */
  const onKey = (e: KeyboardEvent, s: string, i: number) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(s);
      return;
    }
    const n = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
    if (n === null || n < 0 || n >= list.length) return;
    e.preventDefault();
    setFocusRow(n);
    body.current?.querySelectorAll<HTMLElement>("tr.r")[n]?.focus();
  };
  const roving = Math.min(focusRow, Math.max(0, list.length - 1));

  const most = [...heroes].sort((a, b) => b.hits - a.hits)[0];
  const best = [...heroes].filter((h) => h.judged >= 10).sort((a, b) => rate(b) - rate(a))[0];
  const run = [...heroes].sort((a, b) => b.streak - a.streak)[0];
  const bo = [...heroes].sort((a, b) => b.gross - a.gross)[0];
  const updated = new Date(`${asOf}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const detail = (h: HHero, key: string, isClosing: boolean) => (
    <tr className="d" key={key} data-for={isClosing ? undefined : h.s} data-closing={isClosing ? h.s : undefined}>
      <td colSpan={10}>
        <div className="det-wrap">
          <div className="det">
            <div>
              <h4>{h.n}, film by film</h4>
              <p className="hint">Debut to latest. Taller the bar, bigger the hit. Hollow bar means verdict pending.</p>
              <div className="inn">
                {h.career.map((f, i) => (
                  <i key={i} className={`o-${f.o}`} style={{ height: `${LV[f.o] ? 14 + (LV[f.o] as number) * 17 : 24}%` }} data-tip={filmTip(f)} />
                ))}
              </div>
              <div className="innax">
                <span>{h.career[0]?.y ?? ""}</span>
                <span>{h.career.length} films as lead</span>
                <span>{h.career[h.career.length - 1]?.y ?? ""}</span>
              </div>
            </div>
            <div>
              <h4>What makes his {h.idx.toFixed(1)}</h4>
              <p className="hint">Each part is out of 100, against the other ranked heroes.</p>
              <div className="parts">
                {P5.map(([k, l]) => (
                  <div className="part" key={k}>
                    <span>{l}</span>
                    <span className="track">
                      <i style={{ "--w": `${h.parts[k] ?? 0}%` } as React.CSSProperties} />
                    </span>
                    <em>{h.parts[k] == null ? "–" : Math.round(h.parts[k] as number)}</em>
                  </div>
                ))}
              </div>
              <Link className="hlink" href={`/hero/${h.s}`}>
                Go to {h.n}&rsquo;s page →
              </Link>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );

  return (
    <section className="card ix" id="index" aria-labelledby="ixt">
      <div className="sec-head" style={{ paddingBottom: 12 }}>
        <div>
          <span className="kicker">Tolly Index · updated {updated}</span>
          <h2 id="ixt" className="disp">
            {title}
          </h2>
          <p>{intro}</p>
        </div>
      </div>
      <div className="ix-bar">
        <Seg options={SORTS} value={sort} onChange={changeSort} radio label="Rank by" className="rankby" id="ix-sort" />
        {tools}
      </div>
      <div className="tblwrap" ref={wrap}>
        <table className="sc" id="ix-table" data-sort={sort}>
          <thead>
            <tr>
              <th>#</th>
              <th className="l">Hero</th>
              <th className="hide-m" title="Films where he is the hero, since 2000">
                Films
              </th>
              <th className="hide-m c-hits" title="Hits, super hits and blockbusters">
                Hits
              </th>
              <th className="hide-m hide-t" title="Flops and disasters, the ones fans skip in arguments">
                Flops
              </th>
              <th className="hide-m c-rate" title="Hits out of released films">
                Hit %
              </th>
              <th className="hide-m c-gross">
                Box office<small>reported, worldwide</small>
              </th>
              <th className="hide-m hide-t">Biggest film</th>
              <th className="l5col">
                Last 5<small>newest on the right</small>
              </th>
              <th id="ix-valh">{m.h}</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {!list.length && (
              <tr>
                <td colSpan={10} className="l empty">
                  No ranked hero matches &ldquo;{query}&rdquo;. Try a shorter piece of the name.
                </td>
              </tr>
            )}
            {list.map(({ h, r }, li) => {
              const parts = h.n.split(" ");
              const lastWord = parts.pop();
              return (
                <Fragment key={h.s}>
                  <tr
                    className={`r${r?.rank === 1 ? " top1" : ""}`}
                    tabIndex={li === roving ? 0 : -1}
                    data-s={h.s}
                    data-open={open === h.s ? "" : undefined}
                    aria-label={`${r ? rankWords(r.rank, r.tied) : "Not ranked on this"}: ${h.n}. Show every film`}
                    onClick={(e) => onRow(e, h.s)}
                    onKeyDown={(e) => onKey(e, h.s, li)}
                    onFocus={(e) => e.target === e.currentTarget && setFocusRow(li)}
                  >
                    <td className="pos" title={r?.tied ? `Tied ${r.rank}` : undefined}>
                      <span className="pn">{r ? r.rank : "–"}</span>
                    </td>
                    <td className="l">
                      <div className="who">
                        {morph ? (
                          <ViewTransition name={`face-${h.s}`} share="morph" default="none">
                            <Face h={h} />
                          </ViewTransition>
                        ) : (
                          <Face h={h} />
                        )}
                        <span>
                          <b>
                            <Link className="nmlink" href={`/hero/${h.s}`} tabIndex={-1} onClick={(e) => coarse() && e.preventDefault()}>
                              {parts.length ? `${parts.join(" ")} ` : ""}
                              <span className="nw">{lastWord}</span>
                            </Link>
                            {/* The row is the keyboard stop; this button carries the open/closed state for screen readers (a table row
                                cannot), and a press on it bubbles to the row like any other tap. */}
                            <button type="button" className="chev" tabIndex={-1} aria-expanded={open === h.s} aria-label={`${h.n}, every film`} />
                          </b>
                          <small>
                            {h.ind !== "telugu" ? `${h.ind[0].toUpperCase()}${h.ind.slice(1)} · ` : ""}lead since {h.debut}
                          </small>
                          <NameBar w={m.w(h)} />
                          <span className="l5m">
                            <Tickets list={h.last5} label="Last 5" />
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="hide-m">
                      <span className="big">{h.films}</span>
                    </td>
                    <td className="hide-m c-hits">
                      <span className="big">{h.hits}</span>
                    </td>
                    <td className="hide-m hide-t">
                      <span className="big">{h.flops}</span>
                    </td>
                    <td className="hide-m c-rate">
                      <span className="big">{pct(rate(h))}</span>
                    </td>
                    <td className="hide-m c-gross">
                      <span className="big">{h.grossN >= 3 ? inr(h.gross) : "–"}</span>
                      <span className="sub">{h.grossN >= 3 ? `${h.big100} ${h.big100 === 1 ? "film" : "films"} over ₹100 cr` : "too few figures"}</span>
                    </td>
                    <td className="hide-m hide-t" style={{ whiteSpace: "normal", maxWidth: 170 }}>
                      {h.biggest ? (
                        <>
                          <span style={{ fontWeight: 600 }}>{h.biggest.t}</span>
                          <span className="sub">
                            {h.biggest.y} · {inr(h.biggest.g)}
                          </span>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="l5col">
                      <Tickets list={h.last5} label="Last 5" />
                    </td>
                    <td className="score valcol">
                      <div className="scorev">
                        <strong>
                          {m.n(h)}
                          {m.u(h) ? <small className="u">{m.u(h)}</small> : null}
                        </strong>
                      </div>
                      <span className="vsub">{m.sub(h)}</span>
                    </td>
                  </tr>
                  {closing === h.s && open !== h.s && detail(h, `c-${h.s}`, true)}
                  {open === h.s && detail(h, `d-${h.s}`, false)}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <TicketKey present={present} />
      <MoreButton btn={btn} show={show} expanded={expanded} label={moreLabel} toggle={toggleMore} controls="ix-table" collapse={collapse} initial={initial} full={full} />
      <div className="leaders">
        {[
          ["Most hits", most, `${most.films} films`, String(most.hits)],
          ["Best hit rate", best, `${best.hits} of ${best.judged} films`, pct(rate(best))],
          ["Longest hit streak", run, "back-to-back hits", String(run.streak)],
          ["Biggest box office", bo, `${bo.grossN} films with a figure`, inr(bo.gross)],
        ].map(([lbl, h, meta, val], i) => {
          const hh = h as HHero;
          return (
            <div key={lbl as string}>
              <Face h={hh} className="face" />
              <span style={{ minWidth: 0 }}>
                <span className="lbl">{lbl as string}</span>
                <b>
                  <Link href={`/hero/${hh.s}`}>{hh.n}</Link>
                </b>
                <span className="meta">{meta as string}</span>
              </span>
              <span className="val" style={i === 3 ? { fontSize: 22 } : undefined}>
                {val as string}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
