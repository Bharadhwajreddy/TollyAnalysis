"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { dm, todayIST, wdm, weeksFrom } from "@/components/home2/friday";
import { Seg } from "@/components/home2/seg";
import { Swap } from "@/components/home2/swap";
import { Tickets } from "@/components/home2/tickets";
import { initials } from "@/components/home2/util";
import type { FriDirector, FriFilm, FriHero } from "@/lib/home/types";

const noop = () => () => {};
const KIND: Record<FriFilm["kind"], string> = { theatrical: "In theatres", ott: "Direct to OTT", dubbed: "Dubbed" };

/**
 * The week's releases at a glance, in the Friday card's look: every film this week (or the next two), with each
 * tracked hero's last five films as tickets. The full analysis and the audience poll live on the home page.
 */
export function ThisWeek({ films, heroes, directors, builtOn }: { films: FriFilm[]; heroes: Record<string, FriHero>; directors: Record<string, FriDirector>; builtOn: string }) {
  const today = useSyncExternalStore(noop, todayIST, () => builtOn);
  const weeks = useMemo(() => weeksFrom(films, today).slice(0, 3), [films, today]);
  const [k, setK] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const cur = weeks.find((w) => w.fri === k) ?? weeks[0];
  if (!cur) return null;
  const opts = weeks.map((w) => ({ k: w.fri, label: w.title }));

  return (
    <section className="card sec tw" id="this-week" aria-labelledby="tw-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Every Friday · {dm(cur.fri)}</span>
          <h2 id="tw-h" className="disp">
            {cur.title === "This week" ? "This Friday at the movies" : cur.title}
          </h2>
          <p>
            {cur.films.length === 1 ? "One film opens" : `${cur.films.length} films open`} in the week of Friday {dm(cur.fri)}. For each hero we track, the tickets are his last five films, newest on the right.
          </p>
        </div>
        {weeks.length > 1 ? (
          <Seg
            options={opts}
            value={cur.fri}
            onChange={(v) => {
              setDir(weeks.findIndex((w) => w.fri === v) > weeks.indexOf(cur) ? 1 : -1);
              setK(v);
            }}
            label="Week"
            id="tw-week"
          />
        ) : null}
      </div>
      <Swap k={cur.fri} dir={dir} axis="x" dist={28} duration={320}>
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
      <div className="tw-foot">
        <Link className="cmp" href="/#coming" style={{ margin: 0 }}>
          Full analysis and the audience poll →
        </Link>
      </div>
    </section>
  );
}
