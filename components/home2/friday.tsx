"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type TouchEvent } from "react";
import { Poll } from "@/components/home2/poll";
import { Swap } from "@/components/home2/swap";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, initials, motionOK, pct } from "@/components/home2/util";
import type { Outcome } from "@/lib/ledger-types";
import type { FriDirector, FriFilm, FriHero, HAnnounced } from "@/lib/home/types";

const DAY = 864e5;
const noop = () => () => {};
/** Today in India (where the films open), as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** The Friday whose week (Tuesday to Monday) holds this day: Thursday releases belong to that Friday. */
function fridayOf(day: string): string {
  const d = toDate(day);
  const toFri = (5 - d.getUTCDay() + 7) % 7;
  return iso(new Date(d.getTime() + (toFri <= 3 ? toFri : toFri - 7) * DAY));
}
const fmt = (day: string, o: Intl.DateTimeFormatOptions) => toDate(day).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
export const dm = (day: string) => fmt(day, { day: "numeric", month: "short" });
export const wdm = (day: string) => fmt(day, { weekday: "short", day: "numeric", month: "short" });

export interface Week {
  fri: string;
  title: string;
  films: FriFilm[];
}

export function weeksFrom(films: FriFilm[], today: string): Week[] {
  const now = fridayOf(today);
  const next = iso(new Date(toDate(now).getTime() + 7 * DAY));
  const map = new Map<string, FriFilm[]>();
  for (const f of films) {
    const w = fridayOf(f.d);
    if (w < now) continue;
    map.set(w, [...(map.get(w) ?? []), f]);
  }
  // Films with a hero we track first, then by date.
  return [...map]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fri, list]) => ({
      fri,
      title: fri === now ? "This week" : fri === next ? "Next week" : `Week of ${dm(fri)}`,
      films: [...list].sort((a, b) => Number(b.heroes.length > 0) - Number(a.heroes.length > 0) || a.d.localeCompare(b.d) || a.t.localeCompare(b.t)),
    }));
}

const KIND: Record<FriFilm["kind"], string> = { theatrical: "In theatres", ott: "Direct to OTT", dubbed: "Dubbed into Telugu" };
const runtime = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;

type Ctx = { heroes: Record<string, FriHero>; directors: Record<string, FriDirector>; today: string };

/** A hero as the Friday card (and a film page) shows him: rank, hit rate, best run and the films he comes in on. */
export function HeroBlock({ h, many, l5Label = "Walks in with" }: { h: FriHero; many: boolean; l5Label?: string }) {
  return (
    <div className="fc-who">
      <div className="hd">
        {h.img ? <img src={h.img} alt="" width={52} height={52} loading="lazy" /> : <span className="mono">{initials(h.n)}</span>}
        <div style={{ minWidth: 0 }}>
          <span className="role">{many ? "Hero" : "The hero"}</span>
          <b>
            <Link href={`/hero/${h.s}`}>{h.n}</Link>
          </b>
          <span className="rk">{h.rank ? `No. ${h.rank} in the Tolly Index · ${h.idx?.toFixed(1)}` : "Not in the Tolly Index yet"}</span>
        </div>
      </div>
      <div className="fc-stats">
        <div>
          <strong>{h.judged ? pct(h.hits / h.judged) : "—"}</strong>
          <span>hit rate</span>
          <em>{h.judged ? `${h.hits} of ${h.judged}` : "no results yet"}</em>
        </div>
        <div>
          <strong>{h.run}</strong>
          <span>best run</span>
          <em>hits in a row</em>
        </div>
        <div>
          <strong>
            {h.last5.filter((f) => f.o === "hit" || f.o === "blockbuster").length}/{h.last5.length || 5}
          </strong>
          <span>last {h.last5.length || 5}</span>
          <em>were hits</em>
        </div>
      </div>
      <div className="fc-l5">
        <span>{l5Label}</span>
        <Tickets list={h.last5} label={`${h.n}'s last films`} />
      </div>
    </div>
  );
}

export function DirectorBlock({ d, l5Label = "His last films" }: { d: FriDirector; l5Label?: string }) {
  return (
    <div className="fc-who dirc">
      <div className="hd">
        {d.img ? <img src={d.img} alt="" width={52} height={52} loading="lazy" /> : <span className="mono">{initials(d.n)}</span>}
        <div style={{ minWidth: 0 }}>
          <span className="role">The director</span>
          <b>{d.s ? <Link href={`/director/${d.s}`}>{d.n}</Link> : d.n}</b>
          <span className="rk">{d.rank ? `No. ${d.rank} of the directors we rank` : d.films ? "Not ranked yet: needs 4 judged films" : "No earlier film with our heroes on record"}</span>
        </div>
      </div>
      {d.films ? (
        <>
          {d.judged ? (
            <div className="fc-stats">
              <div>
                <strong>{pct(d.hits / d.judged)}</strong>
                <span>hit rate</span>
                <em>
                  {d.hits} of {d.judged}
                </em>
              </div>
              <div>
                <strong>{d.films}</strong>
                <span>{d.films === 1 ? "film" : "films"}</span>
                <em>with our heroes</em>
              </div>
              <div>
                <strong>{d.hits}</strong>
                <span>{d.hits === 1 ? "hit" : "hits"}</span>
                <em>
                  from {d.judged} {d.judged === 1 ? "result" : "results"}
                </em>
              </div>
            </div>
          ) : (
            <p className="fc-one">
              {d.films === 1 ? "One earlier film with a hero we track, and the verdict on it is still pending." : `${d.films} earlier films with heroes we track, and not one verdict in yet.`}
            </p>
          )}
          <div className="fc-l5">
            <span>{l5Label}</span>
            <Tickets list={d.last5} label={`${d.n}'s last films`} />
          </div>
        </>
      ) : null}
    </div>
  );
}

/** The analysis card for one film. */
function FilmCard({ f, ctx, sizer = false }: { f: FriFilm; ctx: Ctx; sizer?: boolean }) {
  const heroes = f.heroes.map((s) => ctx.heroes[s]).filter(Boolean).slice(0, 2);
  const dir = f.dir ? ctx.directors[f.dir] : undefined;
  const released = f.d <= ctx.today;
  const verb = f.kind === "ott" ? (released ? "Streaming since" : "Streams from") : released ? "In cinemas since" : "Opens";
  // Every ticket on the card gets its key entry, right under it.
  const marks = [...new Set([...heroes.flatMap((h) => h.last5), ...(dir?.last5 ?? []), ...f.pairs.flatMap((p) => p.list)].map((x) => x.o))] as Outcome[];
  return (
    <article className="fri-card" aria-label={sizer ? undefined : f.t}>
      <div className="fc-top">
        <span className="kicker">
          {verb} {wdm(f.d)}
          {f.kind === "dubbed" && f.lang ? ` · dubbed from ${f.lang}` : ""}
        </span>
        <h3 className="disp">{f.page ? <Link href={`/film/${f.page}`}>{f.t}</Link> : f.t}</h3>
        <p className="cast">
          {f.cast.join(", ")}
          {f.dir ? ` · directed by ${f.dir}` : ""}
        </p>
        <div className="fc-tags">
          <span>{KIND[f.kind]}</span>
          {f.genres.map((g) => (
            <span key={g}>{g}</span>
          ))}
          {f.runtime ? <span>{runtime(f.runtime)}</span> : null}
          <span>{fmt(f.d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
        {f.page ? (
          <Link className="fc-open" href={`/film/${f.page}`}>
            Open the film page →
          </Link>
        ) : null}
      </div>
      {heroes.length || dir ? (
        <div className="fc-grid">
          {heroes.map((h) => (
            <HeroBlock key={h.s} h={h} many={heroes.length > 1} />
          ))}
          {dir ? <DirectorBlock d={dir} /> : null}
        </div>
      ) : null}
      {!heroes.length ? <p className="fc-none">No hero we track in the lead, so there&rsquo;s no past record to lean on. Pure gut feeling then. Make your call anyway.</p> : null}
      {dir?.s && heroes.length
        ? heroes.map((h) => {
            const p = f.pairs.find((x) => x.hero === h.s);
            return (
              <p className="fc-pair" key={h.s}>
                {p ? (
                  <>
                    <b>
                      {h.n} and {dir.n}
                    </b>{" "}
                    have made {p.films === 1 ? "one film" : `${p.films} films`} together{p.judged ? `: ${p.hits} ${p.hits === 1 ? "hit" : "hits"} from ${p.judged} with a result.` : "."}
                    <Tickets list={p.list} label="Their films together" />
                  </>
                ) : (
                  <>
                    <b>First time together.</b> {h.n} and {dir.n} have never teamed up before, at least not in the films we track.
                  </>
                )}
              </p>
            );
          })
        : null}
      {marks.length ? <TicketKey present={marks} className="fc-key" /> : null}
      <Poll slug={f.key} released={released} title={f.t} />
    </article>
  );
}

/** Up to this many films, a wide screen shows the week's films as a row above a full-width card (no tall empty column). */
const COMPACT = 3;

/** Scrolls the chip row (never the page) so the picked chip is clear of the edge fade. */
function reveal(row: HTMLElement | null, chip: HTMLElement | null) {
  if (!row || !chip || row.scrollWidth <= row.clientWidth + 1) return;
  const pad = 32;
  const l = chip.offsetLeft - pad;
  const r = chip.offsetLeft + chip.offsetWidth + pad - row.clientWidth;
  const to = row.scrollLeft > l ? l : row.scrollLeft < r ? r : null;
  if (to !== null) row.scrollTo({ left: Math.max(0, to), behavior: motionOK() ? "smooth" : "instant" });
}

/** One week: the films as a list (left, or a row of chips on phones and in short weeks) and the card of the selected one. */
function WeekPane({ week, ctx, onKeyNav, swipe, ghost = false }: { week: Week; ctx: Ctx; onKeyNav?: (e: KeyboardEvent) => void; swipe?: SwipeHandlers; ghost?: boolean }) {
  const [sel, setSel] = useState(0);
  const [dir, setDir] = useState(1);
  const [axis, setAxis] = useState<"x" | "y">("y");
  const compact = week.films.length <= COMPACT;
  // On phones (and in short weeks) the films are a row of chips (horizontal tablist); on wider screens a column.
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const across = narrow || compact;
  const list = useRef<HTMLUListElement>(null);
  const ind = useRef<HTMLLIElement>(null);
  const placed = useRef(false);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const f = week.films[sel] ?? week.films[0];

  const place = useCallback(() => {
    const li = list.current?.children[sel + 1] as HTMLElement | undefined; // children[0] is the indicator
    const el = ind.current;
    if (!li || !el) return;
    el.classList.toggle("go", placed.current && motionOK());
    el.style.transform = `translate(${li.offsetLeft}px, ${li.offsetTop}px)`;
    el.style.width = `${li.offsetWidth}px`;
    el.style.height = `${li.offsetHeight}px`;
    placed.current = true;
  }, [sel]);
  useLayoutEffect(place, [place]);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      placed.current = false;
      place();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [place]);

  const pick = (i: number, focus = false) => {
    if (i === sel || i < 0 || i >= week.films.length) return;
    setAxis(across ? "x" : "y");
    setDir(i > sel ? 1 : -1);
    setSel(i);
    const btn = list.current?.querySelectorAll<HTMLButtonElement>(".fri-item")[i];
    if (focus) btn?.focus({ preventScroll: true });
    if (across) reveal(list.current, btn?.parentElement ?? null);
  };

  /* Arrow keys follow what you see: in a chip row ← → move between films, in the column ↑ ↓ do.
     Anywhere else ← → change the week. */
  const onKey = (e: KeyboardEvent) => {
    const inList = !!(e.target as HTMLElement).closest(".fri-list");
    const prev = across ? "ArrowLeft" : "ArrowUp";
    const next = across ? "ArrowRight" : "ArrowDown";
    if (inList && (e.key === prev || e.key === next)) {
      e.preventDefault();
      pick(sel + (e.key === next ? 1 : -1), true);
    } else if (inList && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      pick(e.key === "Home" ? 0 : week.films.length - 1, true);
    } else if (!(inList && (e.key === "ArrowUp" || e.key === "ArrowDown"))) onKeyNav?.(e);
  };

  return (
    <div className={`fri-week${compact ? " compact" : ""}`} onKeyDown={ghost ? undefined : onKey}>
      <div className="fri-side">
        <div className="fri-head">
          <h3 className="disp">
            {week.title}
            {week.title === "This week" ? <span className="badge">Now showing</span> : null}
          </h3>
          <span className="when">
            Friday {dm(week.fri)} · {week.films.length === 1 ? "1 film" : `${week.films.length} films`}
          </span>
        </div>
        <ul className="fri-list" ref={list} role={ghost ? undefined : "tablist"} aria-label={`Films: ${week.title.toLowerCase()}`} aria-orientation={ghost ? undefined : across ? "horizontal" : "vertical"}>
          <li className="fri-ind" ref={ind} role="presentation" aria-hidden />
          {week.films.map((x, i) => {
            const faces = x.heroes.map((s) => ctx.heroes[s]).filter(Boolean).slice(0, 2);
            const on = i === sel;
            return (
              <li key={x.key} role="presentation">
                <button
                  type="button"
                  role="tab"
                  className="fri-item"
                  aria-selected={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(i)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    if (hoverT.current) clearTimeout(hoverT.current);
                    hoverT.current = setTimeout(() => pick(i), 90);
                  }}
                  onPointerLeave={() => hoverT.current && clearTimeout(hoverT.current)}
                >
                  <span style={{ minWidth: 0 }}>
                    {x.d === week.fri ? null : <span className="day">{wdm(x.d)}</span>}
                    <b>{x.t}</b>
                    <small>{faces.length ? faces.map((h) => h.n).join(" & ") : x.cast.slice(0, 2).join(", ")}</small>
                  </span>
                  {faces.length ? (
                    <span className="faces" aria-hidden>
                      {faces.map((h) => (h.img ? <img key={h.s} src={h.img} alt="" width={30} height={30} loading="lazy" /> : <span key={h.s} className="mono">{initials(h.n)}</span>))}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="fri-cardwrap" role={ghost ? undefined : "tabpanel"} aria-label={ghost ? undefined : f.t} {...swipe}>
        {ghost ? (
          <FilmCard f={f} ctx={ctx} />
        ) : (
          <Swap k={f.key} dir={dir} axis={axis} dist={12} duration={DUR.base}>
            <FilmCard f={f} ctx={ctx} />
          </Swap>
        )}
        {/* With a mouse, hovering down the list swaps the card: every card of the week sits (invisibly) in the same
            cell, so the cell is as tall as the tallest and nothing below the section moves while you hover. */}
        {!ghost && !narrow && week.films.length > 1 ? (
          <div className="fri-sizer" aria-hidden inert>
            {week.films.map((x) => (
              <FilmCard key={x.key} f={x} ctx={ctx} sizer />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const narrowQ = "(max-width: 860px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(narrowQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isNarrow = () => window.matchMedia(narrowQ).matches;

type SwipeHandlers = { onTouchStart: (e: TouchEvent) => void; onTouchMove: (e: TouchEvent) => void; onTouchEnd: (e: TouchEvent) => void; onTouchCancel: (e: TouchEvent) => void };

/**
 * A sideways swipe on the film card drags the whole week with the finger, with the neighbouring week peeking in
 * beside it (rubber-band resistance at the first and last week), and on release either carries on to that week from
 * where the finger left it or springs back.
 */
function useWeekSwipe(stage: React.RefObject<HTMLDivElement | null>, go: (d: number, from?: boolean) => void, canGo: (d: number) => boolean, setPeek: (on: boolean) => void): SwipeHandlers {
  const st = useRef<{ x: number; y: number; dx: number; on: boolean | null } | null>(null);
  const layer = () => stage.current?.querySelector<HTMLElement>(":scope > .swap-stage > .layer:not(.leaving)") ?? null;
  const ghosts = () => stage.current?.querySelector<HTMLElement>(":scope > .fri-ghosts") ?? null;
  const end = () => {
    const s = st.current;
    st.current = null;
    const l = layer();
    if (!s?.on || !l) return;
    const W = stage.current?.clientWidth ?? 360;
    const d = s.dx < 0 ? 1 : -1;
    if (Math.abs(s.dx) > Math.min(90, W * 0.22) && canGo(d)) {
      // The real week takes over exactly where its peeking copy is (Swap starts it at dx + W).
      setPeek(false);
      go(d, true);
    } else {
      const from = l.style.transform;
      l.style.transform = "";
      const g = ghosts();
      const gFrom = g?.style.transform ?? "";
      if (g) g.style.transform = "";
      if (motionOK() && from) {
        const o = { duration: DUR.base, easing: "cubic-bezier(.22,1,.36,1)" };
        l.animate([{ transform: from }, { transform: "none" }], o);
        const a = g?.animate([{ transform: gFrom }, { transform: "none" }], o);
        if (a) a.onfinish = () => setPeek(false);
        else setPeek(false);
      } else setPeek(false);
    }
  };
  return {
    onTouchStart: (e) => {
      if ((e.target as HTMLElement).closest(".fri-list, input, select, textarea")) return;
      const t = e.touches[0];
      st.current = { x: t.clientX, y: t.clientY, dx: 0, on: null };
    },
    onTouchMove: (e) => {
      const s = st.current;
      if (!s) return;
      const t = e.touches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (s.on === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        s.on = Math.abs(dx) > Math.abs(dy) * 1.2;
        if (s.on) setPeek(true);
      }
      if (!s.on) return;
      const l = layer();
      if (!l) return;
      s.dx = canGo(dx < 0 ? 1 : -1) ? dx : dx * 0.35;
      l.style.transform = `translateX(${s.dx}px)`;
      const g = ghosts();
      if (g) g.style.transform = `translateX(${s.dx}px)`;
    },
    onTouchEnd: end,
    onTouchCancel: end,
  };
}

const Arrow = ({ left = false }: { left?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {left ? <path d="M12.5 4.5 7 10l5.5 5.5" /> : <path d="M7.5 4.5 13 10l-5.5 5.5" />}
  </svg>
);

/**
 * "This Friday at the movies": a week of films and one analysis card. Hover (desktop) or tap (phone) a film to
 * swap the card; the arrows, ←/→ or a swipe move to another week, which slides in and opens on its first film.
 * Weeks are worked out in the browser from today's date, so a page built days ago still opens on this week.
 */
export function Friday({ films, heroes, directors, announced, builtOn }: { films: FriFilm[]; heroes: Record<string, FriHero>; directors: Record<string, FriDirector>; announced: HAnnounced[]; builtOn: string }) {
  // The server renders the day the page was built; the browser switches to today (after hydration).
  const today = useSyncExternalStore(
    noop,
    todayIST,
    () => builtOn,
  );
  const weeks = useMemo(() => weeksFrom(films, today), [films, today]);
  const [wi, setWi] = useState(0);
  const [dir, setDir] = useState(1);
  const [said, setSaid] = useState("");
  const i = Math.min(wi, Math.max(0, weeks.length - 1));
  const week = weeks[i];
  const ctx = useMemo(() => ({ heroes, directors, today }), [heroes, directors, today]);

  const go = useCallback(
    (d: number) => {
      const n = i + d;
      if (n < 0 || n >= weeks.length) return;
      setDir(d);
      setWi(n);
      setSaid(`${weeks[n].title}, Friday ${dm(weeks[n].fri)}: ${weeks[n].films.length} ${weeks[n].films.length === 1 ? "film" : "films"}`);
    },
    [i, weeks],
  );
  const stageBox = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState(false);
  const swipe = useWeekSwipe(stageBox, go, (d) => i + d >= 0 && i + d < weeks.length, setPeek);
  const onKeyNav = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t?.closest?.("input, select, textarea")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <section className="card sec" id="coming" aria-labelledby="com-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Every Friday</span>
          <h2 id="com-h" className="disp">
            This Friday at the movies
          </h2>
          <p>Here&rsquo;s what opens this week and the weeks after. Tap a film to see the form its hero and director walk in with and whether they&rsquo;ve teamed up before, then put down your prediction before the first show.</p>
        </div>
        <Link href="/releases" className="cmp" style={{ margin: 0 }}>
          Full release calendar →
        </Link>
      </div>
      {week ? (
        <div className="fri">
          <div className="fri-nav">
            <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={i > 0 ? `Previous week: Friday ${dm(weeks[i - 1].fri)}` : "Previous week"} title="Previous week (←)">
              <Arrow left />
            </button>
            <button type="button" className="nx" onClick={() => go(1)} disabled={i >= weeks.length - 1} aria-label={i < weeks.length - 1 ? `Next week: Friday ${dm(weeks[i + 1].fri)}` : "Next week"} title="Next week (→)">
              <Arrow />
            </button>
            <span className="fri-next" aria-hidden>
              {i < weeks.length - 1 ? `Next: ${wdm(weeks[i + 1].fri)}` : i > 0 ? "Last announced week" : ""}
            </span>
          </div>
          <div ref={stageBox} className="fri-stagebox">
            <Swap k={week.fri} dir={dir} axis="x" duration={DUR.base} className="fri-stage">
              <WeekPane week={week} ctx={ctx} onKeyNav={onKeyNav} swipe={swipe} />
            </Swap>
            {/* While a finger drags the week, the weeks either side ride along with it, so the space it uncovers is never blank. */}
            {peek ? (
              <div className="fri-ghosts" aria-hidden inert>
                {i > 0 ? (
                  <div className="fri-ghost prev">
                    <WeekPane week={weeks[i - 1]} ctx={ctx} ghost />
                  </div>
                ) : null}
                {i < weeks.length - 1 ? (
                  <div className="fri-ghost next">
                    <WeekPane week={weeks[i + 1]} ctx={ctx} ghost />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <p className="sr" aria-live="polite">
            {said}
          </p>
        </div>
      ) : (
        <p className="fri-empty">No release dates locked yet. Producers are still playing the date game; check back on Friday.</p>
      )}
      {announced.length ? (
        <div className="later">
          <span className="lab2">Announced for {announced[0].y}</span>
          {announced.map((x) => (
            <span className="it" key={`${x.t}-${x.hs}`}>
              {x.img ? <img src={x.img} alt="" width={26} height={26} loading="lazy" /> : null}
              <span>
                <b>{x.t}</b> <span style={{ color: "var(--muted)" }}>{x.h}</span>
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}
