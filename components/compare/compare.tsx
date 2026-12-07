"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Face } from "@/components/home2/leaderboard";
import { Seg } from "@/components/home2/seg";
import { Ticket, TicketKey, Tickets } from "@/components/home2/tickets";
import { filmTip, inr, pct, tweenText } from "@/components/home2/util";
import { growMarks } from "@/components/scorecard/grow";
import { barHeight } from "@/components/scorecard/innings";
import { PARTS, type CFilm, type CHero, type PickHero } from "@/lib/heroes/types";

const SLOT = ["a", "b", "c", "d"];
const short = (n: string) => (n.length > 14 ? n.split(" ").slice(-1)[0] : n);

interface Metric {
  k: string;
  label: string;
  sub?: string;
  get: (h: CHero) => number | null;
  show: (h: CHero) => string;
  note?: (h: CHero) => string | null;
  /** Lower is better. */
  asc?: boolean;
  /** No leader for this row. */
  plain?: boolean;
}
const rate = (h: CHero) => (h.judged ? h.hits / h.judged : null);
const METRICS: Metric[] = [
  { k: "idx", label: "Tolly Index", sub: "out of 100", get: (h) => h.idx, show: (h) => h.idx?.toFixed(1) ?? "—", note: (h) => (h.rank ? `No. ${h.rank} of ${h.of}` : h.group === "outside" ? "outside the ranking" : "not ranked yet") },
  { k: "films", label: "Films", sub: "as lead", get: (h) => h.films, show: (h) => String(h.films), note: (h) => (h.debut ? `since ${h.debut}` : null) },
  { k: "hits", label: "Hits", get: (h) => h.hits, show: (h) => String(h.hits), note: (h) => `${h.bb} blockbuster${h.bb === 1 ? "" : "s"}` },
  { k: "flops", label: "Flops", sub: "and disasters", get: (h) => h.flops, show: (h) => String(h.flops), asc: true },
  { k: "rate", label: "Hit %", get: rate, show: (h) => (h.judged ? pct(h.hits / h.judged) : "—"), note: (h) => (h.judged ? `${h.hits} of ${h.judged}` : null) },
  { k: "gross", label: "Box office", sub: "reported, worldwide", get: (h) => (h.grossN ? h.gross : null), show: (h) => (h.grossN ? inr(h.gross) : "—"), note: (h) => (h.grossN ? `from ${h.grossN} films` : null) },
  { k: "big100", label: "₹100-cr films", get: (h) => h.big100, show: (h) => String(h.big100) },
  { k: "biggest", label: "Biggest film", get: (h) => h.biggest?.g ?? null, show: (h) => (h.biggest ? inr(h.biggest.g) : "—"), note: (h) => h.biggest?.t ?? null },
  { k: "streak", label: "Best run", sub: "hits in a row", get: (h) => h.streak, show: (h) => String(h.streak) },
  { k: "form", label: "Form", sub: "hits in his last 5", get: (h) => (h.formN ? h.form / h.formN : null), show: (h) => (h.formN ? `${h.form}/${h.formN}` : "—") },
  ...PARTS.map(([k, label]): Metric => ({ k, label, sub: "part of the score", get: (h) => h.parts?.[k] ?? null, show: (h) => (h.parts?.[k] == null ? "—" : String(Math.round(h.parts[k] as number))) })),
];
function leaders(m: Metric, hs: CHero[]): Set<string> {
  if (m.plain) return new Set();
  const vals = hs.map((h) => m.get(h)).filter((v): v is number => v !== null);
  if (vals.length < 2) return new Set();
  const best = m.asc ? Math.min(...vals) : Math.max(...vals);
  const win = hs.filter((h) => m.get(h) === best);
  return win.length === hs.length ? new Set() : new Set(win.map((h) => h.s));
}

export function Compare({ pick, heroes, slugs }: { pick: PickHero[]; heroes: CHero[]; slugs: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sel, setSel] = useState(slugs);
  const [synced, setSynced] = useState(slugs.join());
  if (synced !== slugs.join()) {
    setSynced(slugs.join());
    setSel(slugs);
  }
  const root = useRef<HTMLDivElement>(null);
  const prev = useRef<Map<string, string> | null>(null);
  const [mode, setMode] = useState<"film" | "year">("film");
  const go = (next: string[]) => {
    setSel(next);
    start(() => router.replace(`/compare?heroes=${next.join(",")}`, { scroll: false }));
  };
  const setAt = (i: number, s: string) => {
    const next = [...sel];
    const j = next.indexOf(s);
    if (j >= 0) next[j] = next[i];
    next[i] = s;
    go(next);
  };
  const add = () => {
    const s = pick.find((p) => !sel.includes(p.s));
    if (s) go([...sel, s.s]);
  };

  /* When the heroes change, numbers count from their old values and the bars grow again. */
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const nums = [...el.querySelectorAll<HTMLElement>("[data-tw]")];
    const p = prev.current;
    if (p) {
      nums.forEach((n) => {
        const old = p.get(n.dataset.tw!);
        if (old && old !== n.textContent) tweenText(n, n.textContent ?? "", old, 480);
      });
      growMarks(el);
    }
    prev.current = new Map(nums.map((n) => [n.dataset.tw!, n.textContent ?? ""]));
  }, [heroes]);

  const ranked = heroes.filter((h) => h.parts);
  const groups: [string, PickHero[]][] = [
    ["Ranked", pick.filter((p) => p.group === "ranked")],
    ["Not ranked yet", pick.filter((p) => p.group === "unranked")],
    ["Other industries", pick.filter((p) => p.group === "outside")],
  ];
  const wins = new Map(heroes.map((h) => [h.s, PARTS.filter(([k]) => leaders({ k, label: "", get: (x) => x.parts?.[k] ?? null, show: () => "" }, ranked).has(h.s)).length]));

  return (
    <div ref={root} className={`cmpwrap${pending ? " pending" : ""}`} aria-busy={pending}>
      <section className="card sec cpick" aria-labelledby="cp-h">
        <div className="sec-head">
          <div>
            <h2 id="cp-h" className="disp">
              Who&rsquo;s in?
            </h2>
            <p>Up to four heroes. Swap anyone with the menus; the link updates so you can share it.</p>
          </div>
        </div>
        <div className="cslots" role="group" aria-label="Heroes being compared">
          {sel.map((s, i) => {
            const p = pick.find((x) => x.s === s);
            return (
              <div key={i} className={`cslot s-${SLOT[i]}`}>
                <span className="pick">
                  <span className="pdt" />
                  <select aria-label={`Hero ${i + 1}`} value={s} onChange={(e) => setAt(i, e.target.value)}>
                    {groups.map(([g, list]) =>
                      list.length ? (
                        <optgroup key={g} label={g}>
                          {list.map((h) => (
                            <option key={h.s} value={h.s}>
                              {h.rank ? `#${h.rank} ` : ""}
                              {h.n}
                            </option>
                          ))}
                        </optgroup>
                      ) : null,
                    )}
                  </select>
                </span>
                {sel.length > 2 && (
                  <button type="button" className="crm" aria-label={`Remove ${p?.n ?? s}`} onClick={() => go(sel.filter((x) => x !== s))}>
                    ×
                  </button>
                )}
              </div>
            );
          })}
          {sel.length < 4 && (
            <button type="button" className="cadd" onClick={add}>
              <span aria-hidden>+</span> Add a hero
            </button>
          )}
        </div>
        <div className={`csides n${heroes.length}`}>
          {heroes.map((h, i) => (
            <div key={h.s} className={`cside s-${SLOT[i]}`}>
              <Face h={h} />
              <div className="cs-t">
                <b>
                  <Link href={`/hero/${h.s}`}>{h.n}</Link>
                </b>
                {h.idx != null ? (
                  <>
                    <strong data-tw={`idx-${i}`}>{h.idx.toFixed(1)}</strong>
                    <span className="w">
                      No. {h.rank} · wins {wins.get(h.s)} of 5 parts
                    </span>
                  </>
                ) : (
                  <span className="w nr">{h.group === "outside" ? "Outside the Telugu ranking" : "Not ranked yet"}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card sec" id="parts" aria-labelledby="parts-h">
        <div className="sec-head">
          <div>
            <span className="kicker">The Tolly Index</span>
            <h2 id="parts-h" className="disp">
              Part by part
            </h2>
            <p>
              Each part is out of 100, measured against every ranked hero. The longer bar wins the part.
              {heroes.length > ranked.length ? ` ${heroes.filter((h) => !h.parts).map((h) => h.n).join(" and ")} ${heroes.length - ranked.length === 1 ? "is" : "are"} not ranked, so there are no parts to show.` : ""}
            </p>
          </div>
        </div>
        {ranked.length === 2 ? (
          <Butterfly a={ranked[0]} b={ranked[1]} ia={heroes.indexOf(ranked[0])} ib={heroes.indexOf(ranked[1])} />
        ) : ranked.length > 2 ? (
          <Grouped hs={ranked} slotOf={(h) => SLOT[heroes.indexOf(h)]} />
        ) : (
          <p className="cempty">Pick at least two ranked heroes to compare the parts of the score.</p>
        )}
      </section>

      <section className="card sec" id="numbers" aria-labelledby="num-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Scorecard</span>
            <h2 id="num-h" className="disp">
              Every number
            </h2>
            <p>The leader on each row is marked. Hits are hits, super hits and blockbusters; flops include disasters.</p>
          </div>
        </div>
        <div className="tblwrap">
          <table className={`sc cmpt n${heroes.length}`}>
            <thead>
              <tr>
                <th className="l">
                  <span className="sr">Number</span>
                </th>
                {heroes.map((h, i) => (
                  <th key={h.s} className={`s-${SLOT[i]}`}>
                    <span className="cth">
                      <i className="dotc" aria-hidden />
                      {short(h.n)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => {
                const lead = leaders(m, heroes);
                return (
                  <tr key={m.k} className="r">
                    <td className="l mk">
                      {m.label}
                      {m.sub && <small>{m.sub}</small>}
                    </td>
                    {heroes.map((h, i) => (
                      <td key={h.s} className={`s-${SLOT[i]}${lead.has(h.s) ? " lead" : ""}`}>
                        <span className="big" data-tw={`${m.k}-${i}`}>
                          {m.show(h)}
                        </span>
                        {lead.has(h.s) && <span className="sr"> (leads)</span>}
                        {m.note?.(h) && <span className="sub">{m.note(h)}</span>}
                      </td>
                    ))}
                  </tr>
                );
              })}
              <tr className="r">
                <td className="l mk">
                  Last 5<small>newest on the right</small>
                </td>
                {heroes.map((h) => (
                  <td key={h.s} className="l5c">
                    <Tickets list={h.last5} label={`${h.n}, last 5`} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <TicketKey />
      </section>

      <section className="card sec" id="reels" aria-labelledby="reels-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Side by side</span>
            <h2 id="reels-h" className="disp">
              Careers, film by film
            </h2>
            <p>{mode === "film" ? "Lined up from each hero's first film, so the 10th bar is everyone's 10th film." : "On the calendar, so you can see who was hot in the same years."} Taller bar, better result.</p>
          </div>
        </div>
        <div className="ix-bar">
          <Seg
            options={[
              { k: "film" as const, label: "From the debut" },
              { k: "year" as const, label: "By year" },
            ]}
            value={mode}
            onChange={(k) => {
              setMode(k);
              requestAnimationFrame(() => root.current && growMarks(root.current.querySelector("#reels")!));
            }}
            radio
            label="Line up the careers"
          />
        </div>
        <Reels hs={heroes} mode={mode} />
      </section>

      <div className="duo">
        <Together hs={heroes} />
        <Directors hs={heroes} />
      </div>
    </div>
  );
}

function Butterfly({ a, b, ia, ib }: { a: CHero; b: CHero; ia: number; ib: number }) {
  return (
    <div className="bfly">
      <div className="bf-names">
        <span className={`s-${SLOT[ia]}`}>
          <i className="dotc" aria-hidden />
          {a.n}
        </span>
        <span className={`s-${SLOT[ib]}`}>
          {b.n}
          <i className="dotc" aria-hidden />
        </span>
      </div>
      <ul className="facs" aria-label={`${a.n} against ${b.n}, part by part`}>
        {PARTS.map(([k, l]) => {
          const va = a.parts?.[k] ?? null;
          const vb = b.parts?.[k] ?? null;
          const lead = va != null && vb != null ? Math.sign(va - vb) : 0;
          return (
            <li className="fac" key={k}>
              <div className="row1">
                <span className={lead > 0 ? "lead" : undefined} data-tw={`pa-${k}`}>
                  {va == null ? "—" : va.toFixed(1)}
                </span>
                <span className="lb">{l}</span>
                <span className={lead < 0 ? "lead" : undefined} data-tw={`pb-${k}`}>
                  {vb == null ? "—" : vb.toFixed(1)}
                </span>
              </div>
              <div className="bf" aria-hidden>
                <span>
                  <i className={`s-${SLOT[ia]}`} style={{ "--w": `${va ?? 0}%`, opacity: lead < 0 ? 0.45 : 1 } as React.CSSProperties} />
                </span>
                <span>
                  <i className={`s-${SLOT[ib]}`} style={{ "--w": `${vb ?? 0}%`, opacity: lead > 0 ? 0.45 : 1 } as React.CSSProperties} />
                </span>
              </div>
              <div className="facts">
                <span>{a.facts?.[k] ?? "no data"}</span>
                <span style={{ textAlign: "right" }}>{b.facts?.[k] ?? "no data"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Grouped({ hs, slotOf }: { hs: CHero[]; slotOf: (h: CHero) => string }) {
  return (
    <ul className="gparts">
      {PARTS.map(([k, l]) => {
        const lead = leaders({ k, label: l, get: (h) => h.parts?.[k] ?? null, show: () => "" }, hs);
        return (
          <li key={k}>
            <b className="gp-l">{l}</b>
            {hs.map((h) => {
              const v = h.parts?.[k] ?? null;
              return (
                <div key={h.s} className={`gbar s-${slotOf(h)}${lead.has(h.s) ? " lead" : ""}`}>
                  <span className="gn">{short(h.n)}</span>
                  <span className="gt">
                    <i style={{ "--w": `${v ?? 0}%` } as React.CSSProperties} />
                  </span>
                  <em data-tw={`g-${k}-${h.s}`}>{v == null ? "—" : v.toFixed(1)}</em>
                </div>
              );
            })}
          </li>
        );
      })}
    </ul>
  );
}

function Reels({ hs, mode }: { hs: CHero[]; mode: "film" | "year" }) {
  const max = Math.max(...hs.map((h) => h.career.length), 1);
  const y0 = Math.min(...hs.map((h) => h.career[0]?.y ?? 9999));
  const y1 = Math.max(...hs.map((h) => h.career[h.career.length - 1]?.y ?? 0));
  const years = y1 >= y0 ? Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i) : [];
  const ticks = mode === "film" ? [1, ...[10, 20, 30, 40, 50, 60].filter((t) => t < max - 3), max] : years.filter((y) => y % 5 === 0 || y === y0 || y === y1).filter((y, i, a) => !(y !== y0 && y !== y1 && a.some((z) => z !== y && Math.abs(z - y) < 3 && (z === y0 || z === y1))));
  const bar = (f: CFilm, i: number) => <i key={i} className={`o-${f.o}`} style={{ height: `${barHeight(f)}%` }} data-tip={filmTip(f)} />;
  return (
    <div className="reels">
      {hs.map((h, i) => (
        <div key={h.s} className={`reel s-${SLOT[i]}`}>
          <span className="rl-n">
            <i className="dotc" aria-hidden />
            {h.n}
            <small>{h.career.length} films</small>
          </span>
          {mode === "film" ? (
            <div className="inn rl" role="img" aria-label={`${h.n}: ${h.career.length} films from his debut`} style={{ gridTemplateColumns: `repeat(${max}, minmax(0, 1fr))` }}>
              {h.career.map(bar)}
            </div>
          ) : (
            <div className="inn rl yr" role="img" aria-label={`${h.n}: films by year, ${y0} to ${y1}`} style={{ gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))` }}>
              {years.map((y) => (
                <span key={y} className="yc">
                  {h.career.filter((f) => f.y === y).map(bar)}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
      <div className="rl-ax" aria-hidden>
        {ticks.map((t) => (
          <span key={t} style={{ left: `${mode === "film" ? ((t - 0.5) / max) * 100 : ((t - y0 + 0.5) / years.length) * 100}%` }}>
            {mode === "film" ? (t === 1 ? "1st film" : t) : t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Together({ hs }: { hs: CHero[] }) {
  const map = new Map<string, { f: CFilm; who: number[] }>();
  hs.forEach((h, i) =>
    h.career.forEach((f) => {
      const e = map.get(f.s ?? f.t) ?? { f, who: [] };
      e.who.push(i);
      map.set(f.s ?? f.t, e);
    }),
  );
  const both = [...map.values()].filter((e) => e.who.length > 1).sort((a, b) => b.f.y - a.f.y);
  return (
    <section className="card sec" id="together" aria-labelledby="tg-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Same poster</span>
          <h2 id="tg-h" className="disp">
            Films together
          </h2>
          <p>{both.length ? `${both.length} film${both.length === 1 ? "" : "s"} with two of them in the lead.` : "They have never led a film together."}</p>
        </div>
      </div>
      {both.length > 0 && (
        <ul className="plist one">
          {both.map(({ f, who }) => (
            <li key={f.s ?? f.t}>
              <Ticket o={f.o} tip={filmTip(f)} />
              <span className="pl-n">
                <b>{f.s ? <Link href={`/film/${f.s}`}>{f.t}</Link> : f.t}</b>
                <small>
                  {f.y} · {who.map((i) => hs[i].n).join(" and ")}
                </small>
              </span>
              <span className="dots" aria-hidden>
                {who.map((i) => (
                  <i key={i} className={`dotc s-${SLOT[i]}`} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Directors({ hs }: { hs: CHero[] }) {
  const map = new Map<string, { n: string; s: string | null; per: number[] }>();
  hs.forEach((h, i) =>
    h.career.forEach((f) => {
      if (!f.d) return;
      const k = f.ds ?? f.d;
      const e = map.get(k) ?? { n: f.d, s: f.ds, per: hs.map(() => 0) };
      e.per[i]++;
      map.set(k, e);
    }),
  );
  const common = [...map.values()].filter((d) => d.per.filter(Boolean).length > 1).sort((a, b) => b.per.reduce((x, y) => x + y) - a.per.reduce((x, y) => x + y));
  return (
    <section className="card sec" id="common" aria-labelledby="dc-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Behind the camera</span>
          <h2 id="dc-h" className="disp">
            Directors in common
          </h2>
          <p>{common.length ? `${common.length} director${common.length === 1 ? "" : "s"} worked with more than one of them.` : "No director has worked with more than one of them."}</p>
        </div>
      </div>
      {common.length > 0 && (
        <ul className="plist one">
          {common.slice(0, 12).map((d) => (
            <li key={d.s ?? d.n}>
              <span className="pl-n">
                <b>{d.s ? <Link href={`/director/${d.s}`}>{d.n}</Link> : d.n}</b>
                <small>
                  {d.per.map((c, i) =>
                    c ? (
                      <Fragment key={i}>
                        <span className={`dc s-${SLOT[i]}`}>
                          <i className="dotc" aria-hidden />
                          {short(hs[i].n)} {c}
                        </span>{" "}
                      </Fragment>
                    ) : null,
                  )}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
