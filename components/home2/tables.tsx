"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { MoreButton, useShowMore } from "@/components/home2/show-more";
import { Seg } from "@/components/home2/seg";
import { Face } from "@/components/home2/leaderboard";
import { TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, EASE, initials, inr, motionOK, num, pct, verdictOf } from "@/components/home2/util";
import type { HDirector, HTopFilm } from "@/lib/home/types";

export function DirFace({ d }: { d: { n: string; img: string | null } }) {
  return d.img ? <img className="dimg" src={d.img} alt="" width={40} height={40} loading="lazy" decoding="async" /> : <span className="mono">{initials(d.n)}</span>;
}

/** The directors scorecard. On the home page: the top of the table and a link to the rest; on /directors (`page`): every ranked director. */
export function DirectorsTable({ dirs, page = false }: { dirs: HDirector[]; page?: boolean }) {
  const { n: shown, wrap, btn, toggle: toggleMore, label: moreLabel, expanded, show } = useShowMore(dirs.length, page ? 10 : 5, page ? 25 : 10, "dirs");
  return (
    <section className="card sec" id={page ? "ranked" : "directors"} aria-labelledby="dir-h">
      <div className="sec-head">
        {page ? (
          <div>
            <span className="kicker">The scorecard · {dirs.length} ranked</span>
            <h2 id="dir-h" className="disp">
              Ranked by hit rate
            </h2>
            <p>
              Sorted by hit rate. If two are level, the one with more judged films goes first, then more hits, then the bigger box office. Four films with a known result gets you on the table, so nobody rides one lucky
              hit. The tickets on the right are his films, newest at the end.
            </p>
          </div>
        ) : (
          <>
            <div>
              <span className="kicker">Directors</span>
              <h2 id="dir-h" className="disp">
                Who makes the hits?
              </h2>
              <p>
                Fans fight over heroes, but half the time the real mass is behind the camera. These directors deliver most often, counting their Telugu films since 2000. It takes 4 films with a known result to get
                on the table, so one lucky Sankranti hit won&rsquo;t do it.
              </p>
            </div>
            <Link href="/directors" className="cmp" style={{ margin: 0 }}>
              All directors →
            </Link>
          </>
        )}
      </div>
      <div className="tblwrap" ref={wrap}>
        <table className="sc" id="dir-table">
          <thead>
            <tr>
              <th>#</th>
              <th className="l">Director</th>
              <th className="hide-m">Films</th>
              <th className="hide-m">Hits</th>
              <th>Hit %</th>
              <th className="hide-m">
                Box office<small>reported, worldwide</small>
              </th>
              <th className="hide-m hide-t">Biggest film</th>
              <th className="l5col">Last 5</th>
              <th className="l hide-m hide-t">His regular heroes</th>
            </tr>
          </thead>
          <tbody>
            {dirs.slice(0, shown).map((d, i) => (
              <tr key={d.s} className={`r${i === 0 ? " top1" : ""}`}>
                <td className="pos">{d.rank}</td>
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
                        {d.first}–{d.last}
                      </small>
                      <span className="l5m">
                        <Tickets list={d.last5} label="Last 5" />
                      </span>
                    </span>
                  </div>
                </td>
                <td className="hide-m">
                  <span className="big">{d.films}</span>
                </td>
                <td className="hide-m">
                  <span className="big">{d.hits}</span>
                  <span className="sub">of {d.judged} with a result</span>
                </td>
                <td>
                  <span className="big">{pct(d.rate)}</span>
                </td>
                <td className="hide-m">
                  <span className="big">{d.grossN >= 3 ? inr(d.gross) : "—"}</span>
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
                    "—"
                  )}
                </td>
                <td className="l5col">
                  <Tickets list={d.last5} label="Last 5" />
                </td>
                <td className="l hide-m hide-t hw">
                  <span className="hw-f">{d.heroes.map((h) => (h.img ? <img key={h.s} src={h.img} alt="" data-tip={h.n} loading="lazy" /> : <span key={h.s} className="mono rd" data-tip={h.n}>{initials(h.n)}</span>))}</span>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TicketKey present={dirs.slice(0, shown).flatMap((d) => d.last5.map((f) => f.o))} />
      <MoreButton btn={btn} show={show} expanded={expanded} label={moreLabel} toggle={toggleMore} controls="dir-table" />
    </section>
  );
}

const TABS = [
  { k: "loved", label: "Most loved" },
  { k: "biggest", label: "Biggest box office" },
] as const;

export function FilmsTable({ loved, biggest }: { loved: HTopFilm[]; biggest: HTopFilm[] }) {
  const [tab, setTab] = useState<"loved" | "biggest">("loved");
  const { n: shown, wrap, btn, toggle: toggleMore, label: moreLabel, expanded, show } = useShowMore(10, 5, 10, "films");
  const body = useRef<HTMLTableSectionElement>(null);
  const swapped = useRef(false);
  const list = tab === "loved" ? loved : biggest;

  const change = (k: "loved" | "biggest") => {
    const tb = body.current;
    if (!tb || !motionOK()) return setTab(k);
    tb.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-4px)" }], { duration: DUR.fast, easing: EASE, fill: "forwards" }).onfinish = () => {
      swapped.current = true;
      setTab(k);
    };
  };
  useLayoutEffect(() => {
    const tb = body.current;
    if (!tb || !swapped.current) return;
    swapped.current = false;
    tb.getAnimations().forEach((a) => a.cancel());
    tb.querySelectorAll("tr").forEach((tr, i) => tr.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: DUR.base, delay: i * 20, easing: EASE, fill: "backwards" }));
  }, [tab]);

  return (
    <section className="card sec" id="films" aria-labelledby="films-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Films</span>
          <h2 id="films-h" className="disp">
            The films we keep going back to
          </h2>
          <p>
            {tab === "loved"
              ? "Forget the collection posters for a minute. This list goes by love: how much people liked the film and how many found it, plus whether it still gets rewatched and quoted years later. Telugu-made films only."
              : "Now the posters. Reported worldwide gross with every language added up, Telugu-made films only. Reported, mind you, not audited."}
          </p>
        </div>
        <Seg options={TABS} value={tab} onChange={change} label="List" id="films-tab" />
      </div>
      <div className="tblwrap" ref={wrap}>
        <table className="sc" id="films-table">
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
                Film score<small className="hide-m">out of 100</small>
              </th>
            </tr>
          </thead>
          <tbody ref={body}>
            {list.slice(0, shown).map((f, i) => (
              <tr key={`${tab}-${f.s}`} className={`r${i === 0 ? " top1" : ""}`}>
                <td className="pos">{f.rk ?? i + 1}</td>
                <td className="l">
                  <div className="who">
                    <Face h={f.h[0] ?? { n: f.t, img: null }} />
                    <span>
                      <b>
                        {f.s ? (
                          <Link className="nmlink" href={`/film/${f.s}`}>
                            {f.t}
                          </Link>
                        ) : (
                          f.t
                        )}
                      </b>
                      <small>
                        {f.y}
                        {tab === "biggest" && f.g ? ` · ${inr(f.g)}` : ""}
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
                      {f.dir}
                    </Link>
                  ) : (
                    (f.dir ?? "—")
                  )}
                </td>
                <td className="hide-t">
                  <Tickets list={[f]} label="Result" />{" "}
                  <span className="sub" style={{ display: "inline", marginLeft: 6 }}>
                    {verdictOf(f)}
                  </span>
                </td>
                <td className="hide-m">
                  <span className="big">{num(f.g)}</span>
                </td>
                <td className="hide-m hide-t">
                  <span className="big">{num(f.b)}</span>
                  {f.b && f.g ? <span className="sub">{(f.g / f.b).toFixed(1)}× budget</span> : null}
                </td>
                <td className="score">
                  <div className="scorev">
                    <span className="track t-row">
                      <i style={{ "--w": `${f.sc ?? 0}%` } as React.CSSProperties} />
                    </span>
                    <strong style={{ fontSize: 24 }}>{f.sc == null ? "—" : f.sc.toFixed(1)}</strong>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TicketKey present={list.slice(0, shown).map((f) => f.o)} />
      <MoreButton btn={btn} show={show} expanded={expanded} label={moreLabel} toggle={toggleMore} controls="films-table" />
    </section>
  );
}
