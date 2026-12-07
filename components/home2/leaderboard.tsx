"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { Fragment, ViewTransition, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { MoreButton, useShowMore } from "@/components/home2/show-more";
import { Seg } from "@/components/home2/seg";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { EASE, LV, filmTip, initials, inr, motionOK, pct, tweenText } from "@/components/home2/util";
import type { HHero, PartKey } from "@/lib/home/types";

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

/** Folds a name for search ("N.T.R." finds "NTR"). */
export const foldName = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

export function Leaderboard({
  heroes,
  asOf,
  all = false,
  query = "",
  morph = false,
  title = "The leaderboard",
  intro = "Sort it your way. Pick Box office, Hit % or Form and the right-hand column switches with it. Tap any hero to see every film he has done.",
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
  intro?: string;
  tools?: ReactNode;
}) {
  const [sort, setSort] = useState<SortKey>("idx");
  const [open, setOpen] = useState<string | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const { n: shown, wrap, btn, toggle: toggleMore, label: moreLabel, expanded, show } = useShowMore(heroes.length, all ? heroes.length : 5);
  const body = useRef<HTMLTableSectionElement>(null);
  const flip = useRef<Map<string, { top: number; val: string | null }> | null>(null);

  const maxGross = Math.max(...heroes.map((h) => h.gross));
  const maxHits = Math.max(...heroes.map((h) => h.hits));
  const VAL: Record<SortKey, { h: string; v: (h: HHero) => string; w: (h: HHero) => number; sub: (h: HHero) => string }> = {
    idx: { h: "Score", v: (h) => h.idx.toFixed(1), w: (h) => h.idx, sub: () => "Tolly Index" },
    gross: {
      h: "Box office",
      v: (h) => (h.grossN >= 3 ? `₹${Math.round(h.gross).toLocaleString("en-IN")}` : "—"),
      w: (h) => (h.grossN >= 3 ? (h.gross / maxGross) * 100 : 0),
      sub: (h) => (h.grossN >= 3 ? `cr · ${h.grossN} films` : "too few figures"),
    },
    rate: { h: "Hit %", v: (h) => pct(rate(h)), w: (h) => rate(h) * 100, sub: (h) => `${h.hits} of ${h.judged} films${h.judged < 8 ? " · too few to rank" : ""}` },
    hits: { h: "Hits", v: (h) => String(h.hits), w: (h) => (h.hits / maxHits) * 100, sub: (h) => `${h.bb} blockbuster${h.bb === 1 ? "" : "s"}` },
    form: { h: "Form", v: (h) => `${h.form}/${h.formN || 5}`, w: (h) => (h.formN ? (h.form / h.formN) * 100 : 0), sub: (h) => `hits in his last ${h.formN || 5} with a result` },
  };
  const m = VAL[sort];

  const sorted = useMemo(() => {
    const k = sort;
    return [...heroes].sort((a, b) =>
      k === "gross"
        ? (b.grossN >= 3 ? b.gross : -1) - (a.grossN >= 3 ? a.gross : -1)
        : k === "rate"
          ? Number(b.judged >= 8) - Number(a.judged >= 8) || rate(b) - rate(a)
          : k === "hits"
            ? b.hits - a.hits
            : k === "form"
              ? b.form / (b.formN || 5) - a.form / (a.formN || 5) || a.rank - b.rank
              : a.rank - b.rank,
    );
  }, [heroes, sort]);
  const q = foldName(query);
  const list = sorted.map((h, i) => ({ h, pos: i + 1 })).filter((x, i) => (q ? foldName(x.h.n).includes(q) : i < shown));

  /* Re-sort with FLIP: rows glide from where they were; the right-hand number counts to its new value. */
  const changeSort = (k: SortKey) => {
    const before = new Map<string, { top: number; val: string | null }>();
    body.current?.querySelectorAll<HTMLTableRowElement>("tr.r").forEach((tr) => before.set(tr.dataset.s!, { top: tr.getBoundingClientRect().top, val: tr.querySelector(".scorev strong")?.textContent ?? null }));
    flip.current = before;
    setSort(k);
  };
  useLayoutEffect(() => {
    const before = flip.current;
    flip.current = null;
    if (!before || !body.current) return;
    body.current.querySelectorAll<HTMLTableRowElement>("tr").forEach((tr, i) => {
      const key = tr.dataset.s;
      const b = key ? before.get(key) : undefined;
      const st = tr.querySelector<HTMLElement>(".scorev strong");
      if (st && b?.val != null) tweenText(st, st.textContent ?? "", b.val, 560);
      if (!motionOK()) return;
      if (b) {
        const dy = b.top - tr.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) tr.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 460, easing: EASE });
      } else if (key) tr.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 340, delay: 60 + Math.min(i, 10) * 30, easing: EASE, fill: "backwards" });
      tr.querySelectorAll<HTMLElement>(".track i").forEach((t) => t.animate([{ width: "0%" }, { width: getComputedStyle(t).width }], { duration: 520, easing: EASE }));
    });
  }, [sort]);

  /* Expand / collapse a row: the height animates, the career bars grow in, the part bars fill. */
  useLayoutEffect(() => {
    if (!open || !body.current || !motionOK()) return;
    const d = body.current.querySelector<HTMLElement>(`tr.d[data-for="${open}"]`);
    const w = d?.querySelector<HTMLElement>(".det-wrap");
    if (!d || !w) return;
    const H = w.offsetHeight;
    w.animate([{ height: "0px", opacity: 0 }, { height: `${H}px`, opacity: 1 }], { duration: 340, easing: EASE });
    const bars = [...w.querySelectorAll<HTMLElement>(".inn i")];
    bars.forEach((b, i) => b.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 420, delay: 80 + (i / bars.length) * 260, easing: EASE, fill: "backwards" }));
    w.querySelectorAll<HTMLElement>(".part .track i").forEach((b, i) => b.animate([{ width: "0%" }, { width: getComputedStyle(b).width }], { duration: 520, delay: 120 + i * 50, easing: EASE, fill: "backwards" }));
    const t = setTimeout(() => {
      const r = d.getBoundingClientRect();
      const tr = d.previousElementSibling;
      if (r.bottom > innerHeight - 12 && tr) {
        const hdr = document.querySelector(".site")?.getBoundingClientRect().bottom ?? 0;
        window.scrollBy({ top: Math.min(r.bottom - innerHeight + 24, tr.getBoundingClientRect().top - hdr - 8), behavior: "smooth" });
      }
    }, 360);
    return () => clearTimeout(t);
  }, [open]);
  useLayoutEffect(() => {
    if (!closing || !body.current) return;
    const w = body.current.querySelector<HTMLElement>(`tr.d[data-closing="${closing}"] .det-wrap`);
    if (!w || !motionOK()) {
      setClosing(null);
      return;
    }
    const a = w.animate([{ height: `${w.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 240, easing: EASE, fill: "forwards" });
    a.onfinish = () => setClosing(null);
  }, [closing]);

  const toggle = (s: string) => {
    if (open && open !== s) setClosing(open);
    if (open === s) setClosing(s);
    setOpen(open === s ? null : s);
  };
  const onRow = (e: MouseEvent, s: string) => {
    if ((e.target as HTMLElement).closest("a")) return;
    toggle(s);
  };
  const onKey = (e: KeyboardEvent, s: string) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      toggle(s);
    }
  };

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
              <h4>{h.n}: every film, one bar each</h4>
              <p className="hint">Oldest film on the left. Taller bar, better result. Hollow means it is too early to call.</p>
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
              <p className="hint">Each part is out of 100, measured against the other ranked heroes.</p>
              <div className="parts">
                {P5.map(([k, l]) => (
                  <div className="part" key={k}>
                    <span>{l}</span>
                    <span className="track">
                      <i style={{ "--w": `${h.parts[k] ?? 0}%` } as React.CSSProperties} />
                    </span>
                    <em>{h.parts[k] == null ? "—" : Math.round(h.parts[k] as number)}</em>
                  </div>
                ))}
              </div>
              <Link className="hlink" href={`/hero/${h.s}`}>
                Open {h.n}&rsquo;s page →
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
              <th className="hide-m" title="Films as lead since 2000">
                Films
              </th>
              <th className="hide-m" title="Hits, super hits and blockbusters">
                Hits
              </th>
              <th className="hide-m hide-t" title="Flops and disasters">
                Flops
              </th>
              <th className="hide-m" title="Hits among films with a known result">
                Hit %
              </th>
              <th className="hide-m">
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
                  No ranked hero matches &ldquo;{query}&rdquo;.
                </td>
              </tr>
            )}
            {list.map(({ h, pos }) => {
              const parts = h.n.split(" ");
              const lastWord = parts.pop();
              return (
                <Fragment key={h.s}>
                  <tr className={`r${pos === 1 ? " top1" : ""}`} tabIndex={0} data-s={h.s} aria-expanded={open === h.s} aria-label={`${pos}. ${h.n}: show every film`} onClick={(e) => onRow(e, h.s)} onKeyDown={(e) => onKey(e, h.s)}>
                    <td className="pos">{pos}</td>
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
                            <Link className="nmlink" href={`/hero/${h.s}`}>
                              {parts.length ? `${parts.join(" ")} ` : ""}
                              <span className="nw">{lastWord}</span>
                            </Link>
                            <span className="chev" aria-hidden />
                          </b>
                          <small>
                            {h.ind !== "telugu" ? `${h.ind[0].toUpperCase()}${h.ind.slice(1)} · ` : ""}lead since {h.debut}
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
                      <span className="big">{pct(rate(h))}</span>
                    </td>
                    <td className="hide-m">
                      <span className="big">{h.grossN >= 3 ? inr(h.gross) : "—"}</span>
                      <span className="sub">{h.grossN >= 3 ? `${h.big100} films over ₹100 cr` : "too few figures"}</span>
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
                        "—"
                      )}
                    </td>
                    <td className="l5col">
                      <Tickets list={h.last5} label="Last 5" />
                    </td>
                    <td className="score valcol">
                      <div className="scorev">
                        <span className="track t-row">
                          <i style={{ "--w": `${m.w(h)}%` } as React.CSSProperties} />
                        </span>
                        <strong key={sort}>{m.v(h)}</strong>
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
      <TicketKey />
      <MoreButton btn={btn} show={show} expanded={expanded} label={moreLabel} toggle={toggleMore} controls="ix-table" />
      <div className="leaders">
        {[
          ["Most hits", most, `${most.films} films`, String(most.hits)],
          ["Best hit rate", best, `${best.hits} of ${best.judged} films`, pct(rate(best))],
          ["Longest run of hits", run, "hits in a row", String(run.streak)],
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
