"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { dm, todayIST, wdm, weeksFrom } from "@/components/home2/friday";
import { Swap } from "@/components/home2/swap";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, initials } from "@/components/home2/util";
import type { FriDirector, FriFilm, FriHero } from "@/lib/home/types";
import type { Outcome } from "@/lib/ledger-types";

const noop = () => () => {};
const KIND: Record<FriFilm["kind"], string> = { theatrical: "In theatres", ott: "Direct to OTT", dubbed: "Dubbed" };

const Arrow = ({ left = false }: { left?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {left ? <path d="M12.5 4.5 7 10l5.5 5.5" /> : <path d="M7.5 4.5 13 10l-5.5 5.5" />}
  </svg>
);

/**
 * The week's releases at a glance, in the Friday card's look: every film of the week, with each tracked hero's
 * last five films as tickets. Weeks move the way they do on the home page: ‹ › arrows (or ← →) with the next
 * Friday named under them, and the new week slides in from the side it came from. The full analysis and the
 * audience poll live on the home page.
 */
export function ThisWeek({ films, heroes, directors, builtOn }: { films: FriFilm[]; heroes: Record<string, FriHero>; directors: Record<string, FriDirector>; builtOn: string }) {
  const today = useSyncExternalStore(noop, todayIST, () => builtOn);
  const weeks = useMemo(() => weeksFrom(films, today), [films, today]);
  const [wi, setWi] = useState(0);
  const [dir, setDir] = useState(1);
  const [said, setSaid] = useState("");
  const i = Math.min(wi, Math.max(0, weeks.length - 1));
  const cur = weeks[i];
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
  if (!cur) return null;
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.("input, select, textarea")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  const label = i < weeks.length - 1 ? `Next: ${wdm(weeks[i + 1].fri)}` : weeks.length > 1 ? "Last announced week" : "";

  return (
    <section className="card sec tw" id="this-week" aria-labelledby="tw-h" onKeyDown={onKey}>
      <div className="sec-head">
        <div>
          <span className="kicker">Every Friday · {dm(cur.fri)}</span>
          <h2 id="tw-h" className="disp">
            {cur.title === "This week" ? "This Friday at the movies" : cur.title}
          </h2>
          <p>
            {cur.films.length === 1
              ? `Just one film opens in the week of Friday ${dm(cur.fri)}, so it has the screens to itself.`
              : cur.films.length >= 5
                ? `${cur.films.length} films fight for screens in the week of Friday ${dm(cur.fri)}. Busy one.`
                : `${cur.films.length} films open in the week of Friday ${dm(cur.fri)}.`}{" "}
            Next to each hero we track: his last five films, newest on the right.
          </p>
        </div>
        {weeks.length > 1 ? (
          <div className="fri-nav tw-nav">
            <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={i > 0 ? `Previous week: Friday ${dm(weeks[i - 1].fri)}` : "Previous week"} title="Previous week (←)">
              <Arrow left />
            </button>
            <button type="button" className="nx" onClick={() => go(1)} disabled={i >= weeks.length - 1} aria-label={i < weeks.length - 1 ? `Next week: Friday ${dm(weeks[i + 1].fri)}` : "Next week"} title="Next week (→)">
              <Arrow />
            </button>
            <span className="fri-next" aria-hidden>
              {label}
            </span>
          </div>
        ) : null}
      </div>
      <Swap k={cur.fri} dir={dir} axis="x" duration={DUR.base}>
        <ul className="tw-grid">
          {cur.films.map((f) => {
            const hs = f.heroes.map((s) => heroes[s]).filter(Boolean).slice(0, 2);
            const d = f.dir ? directors[f.dir] : undefined;
            return (
              <li key={f.key} className="tw-film">
                <span className="tw-day">
                  {wdm(f.d)} · {KIND[f.kind]}
                  {f.kind === "dubbed" && f.lang ? ` from ${f.lang}` : ""}
                </span>
                <b className="tw-t">{f.page ? <Link href={`/film/${f.page}`}>{f.t}</Link> : f.t}</b>
                <span className="tw-cast">
                  {f.cast.slice(0, 3).join(", ")}
                  {f.dir ? (
                    <>
                      {" · dir. "}
                      {d?.s ? <Link href={`/director/${d.s}`}>{f.dir}</Link> : f.dir}
                    </>
                  ) : null}
                </span>
                {hs.map((h) => (
                  <span className="tw-hero" key={h.s}>
                    {h.img ? <img src={h.img} alt="" width={30} height={30} loading="lazy" /> : <span className="mono rd">{initials(h.n)}</span>}
                    <Link href={`/hero/${h.s}`}>{h.n}</Link>
                    <Tickets list={h.last5} label={`${h.n}'s last films`} />
                  </span>
                ))}
              </li>
            );
          })}
        </ul>
      </Swap>
      <TicketKey className="tw-key" present={[...new Set(cur.films.flatMap((f) => f.heroes.map((s) => heroes[s]).filter(Boolean).slice(0, 2).flatMap((h) => h.last5.map((x) => x.o))))] as Outcome[]} />
      <p className="sr" aria-live="polite">
        {said}
      </p>
      <div className="tw-foot">
        <Link className="cmp" href="/#coming" style={{ margin: 0 }}>
          Full breakdown, and your prediction →
        </Link>
      </div>
    </section>
  );
}
