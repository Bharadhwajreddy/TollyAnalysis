"use client";

import { ShareButton } from "@/components/share/share-button";
import Link from "next/link";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Face } from "@/components/home2/leaderboard";
import { Seg } from "@/components/home2/seg";
import { Ticket, TicketKey, Tickets } from "@/components/home2/tickets";
import { DUR, EASE, filmTip, inr, motionOK, pct, tweenText } from "@/components/home2/util";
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
  /** Starts a group of rows under its own heading (shown once, not on every row). */
  group?: string;
}
const rate = (h: CHero) => (h.judged ? h.hits / h.judged : null);
const METRICS: Metric[] = [
  { k: "idx", label: "Tolly Index", sub: "out of 100", get: (h) => h.idx, show: (h) => h.idx?.toFixed(1) ?? "—", note: (h) => (h.rank ? `No. ${h.rank} of ${h.of}` : "not ranked yet") },
  { k: "films", label: "Films", sub: "as lead", get: (h) => h.films, show: (h) => String(h.films), note: (h) => (h.debut ? `since ${h.debut}` : null) },
  { k: "hits", label: "Hits", get: (h) => h.hits, show: (h) => String(h.hits), note: (h) => `${h.bb} blockbuster${h.bb === 1 ? "" : "s"}` },
  { k: "flops", label: "Flops", sub: "and disasters", get: (h) => h.flops, show: (h) => String(h.flops), asc: true },
  { k: "rate", label: "Hit %", get: rate, show: (h) => (h.judged ? pct(h.hits / h.judged) : "—"), note: (h) => (h.judged ? `${h.hits} of ${h.judged}` : null) },
  { k: "gross", label: "Box office", sub: "reported, worldwide", get: (h) => (h.grossN ? h.gross : null), show: (h) => (h.grossN ? inr(h.gross) : "—"), note: (h) => (h.grossN ? `from ${h.grossN} films` : null) },
  { k: "big100", label: "₹100-cr films", get: (h) => h.big100, show: (h) => String(h.big100) },
  { k: "biggest", label: "Biggest film", get: (h) => h.biggest?.g ?? null, show: (h) => (h.biggest ? inr(h.biggest.g) : "—"), note: (h) => h.biggest?.t ?? null },
  { k: "streak", label: "Best run", sub: "hits in a row", get: (h) => h.streak, show: (h) => String(h.streak) },
  { k: "form", label: "Form", sub: "hits in his last 5", get: (h) => (h.formN ? h.form / h.formN : null), show: (h) => (h.formN ? `${h.form}/${h.formN}` : "—") },
  ...PARTS.map(([k, label], i): Metric => ({ k, label, group: i === 0 ? "Tolly Index parts" : undefined, get: (h) => h.parts?.[k] ?? null, show: (h) => (h.parts?.[k] == null ? "—" : (h.parts[k] as number).toFixed(1)) })),
];

type Before = { keys: Set<string>; rects: Map<string, DOMRect>; texts: Map<string, string> };
function leaders(m: Metric, hs: CHero[]): Set<string> {
  if (m.plain) return new Set();
  const vals = hs.map((h) => m.get(h)).filter((v): v is number => v !== null);
  if (vals.length < 2) return new Set();
  const best = m.asc ? Math.min(...vals) : Math.max(...vals);
  const win = hs.filter((h) => m.get(h) === best);
  return win.length === hs.length ? new Set() : new Set(win.map((h) => h.s));
}

export function Compare({ pick, heroes: initial, slugs }: { pick: PickHero[]; heroes: CHero[]; slugs: string[] }) {
  const [sel, setSel] = useState(slugs);
  /** Each hero keeps his colour while he is on the page; a hero who joins takes the first free one. */
  const [tint, setTint] = useState<Record<string, string>>(() => Object.fromEntries(slugs.map((s, i) => [s, SLOT[i]])));
  const col = (s: string) => tint[s] ?? SLOT[Math.max(0, sel.indexOf(s))];
  const [cache, setCache] = useState<Record<string, CHero>>(() => Object.fromEntries(initial.map((h) => [h.s, h])));
  const [synced, setSynced] = useState(slugs.join());
  if (synced !== slugs.join()) {
    // Arrived here again from a link elsewhere (search, a hero page): start from what the server sent.
    setSynced(slugs.join());
    setSel(slugs);
    setTint(Object.fromEntries(slugs.map((s, i) => [s, SLOT[i]])));
    setCache((c) => ({ ...c, ...Object.fromEntries(initial.map((h) => [h.s, h])) }));
  }
  const heroes = sel.map((s) => cache[s]).filter((h): h is CHero => !!h);
  const loading = sel.filter((s) => !cache[s]);
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Before | null>(null);
  const [mode, setMode] = useState<"film" | "year">("film");

  /** Note what is on screen (keys, positions, numbers) just before a change, so only the difference animates. */
  const snap = () => {
    const el = root.current;
    if (!el) return;
    before.current = {
      keys: new Set([...el.querySelectorAll<HTMLElement>("[data-k]")].map((e) => e.dataset.k!)),
      rects: new Map([...el.querySelectorAll<HTMLElement>("[data-flip]")].map((e) => [e.dataset.flip!, e.getBoundingClientRect()])),
      texts: new Map([...el.querySelectorAll<HTMLElement>("[data-tw]")].map((e) => [e.dataset.tw!, e.textContent ?? ""])),
    };
  };

  /*
   * Picking heroes is not a navigation: the link updates in place (history.replaceState) and only the heroes
   * that are new are fetched, so the page never cross-fades and nothing else on it moves except what changed.
   */
  const go = (next: string[], keep?: { from: string; to: string }) => {
    snap();
    setSel(next);
    setTint((t) => {
      const out: Record<string, string> = {};
      for (const s of next) if (t[s]) out[s] = t[s];
      if (keep && t[keep.from] && !out[keep.to]) out[keep.to] = t[keep.from];
      for (const s of next) if (!out[s]) out[s] = SLOT.find((c) => !Object.values(out).includes(c)) ?? "a";
      return out;
    });
    window.history.replaceState(window.history.state, "", `/compare?heroes=${next.join(",")}`);
    const need = next.filter((s) => !cache[s]);
    if (!need.length) return;
    fetch(`/api/compare/heroes?heroes=${need.join(",")}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { heroes: CHero[] }) => {
        snap();
        setCache((c) => ({ ...c, ...Object.fromEntries(d.heroes.map((h) => [h.s, h])) }));
      })
      .catch(() => {
        // Could not load them: the link already says who is in, so a normal reload shows the same page.
        window.location.reload();
      });
  };
  const setAt = (i: number, s: string) => {
    const next = [...sel];
    const j = next.indexOf(s);
    if (j >= 0) next[j] = next[i];
    next[i] = s;
    // A hero swapped in through a slot's menu takes that slot's colour.
    go(next, j >= 0 ? undefined : { from: sel[i], to: s });
  };

  /* After a change: moved blocks glide from where they were, new ones grow in, numbers that changed count. */
  useLayoutEffect(() => {
    const el = root.current;
    const b = before.current;
    before.current = null;
    if (!el || !b || !motionOK()) return;
    let moved = false;
    el.querySelectorAll<HTMLElement>("[data-flip]").forEach((e) => {
      const r0 = b.rects.get(e.dataset.flip!);
      if (!r0) return;
      const r1 = e.getBoundingClientRect();
      const dx = r0.left - r1.left;
      const dy = r0.top - r1.top;
      // A card that also changes width (2-up to 3-up on a phone) eases its width too, so it never snaps narrower.
      const dw = Math.abs(r0.width - r1.width) > 1;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || dw) {
        moved = true;
        e.animate(
          dw
            ? [
                { transform: `translate(${dx}px, ${dy}px)`, width: `${r0.width}px` },
                { transform: "none", width: `${r1.width}px` },
              ]
            : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          { duration: DUR.base, easing: EASE },
        );
      }
    });
    el.querySelectorAll<HTMLElement>("[data-k]").forEach((e) => {
      if (b.keys.has(e.dataset.k!)) return;
      // New blocks fade in once the others have mostly made room for them.
      e.animate([{ opacity: 0, transform: "translateY(6px) scale(0.98)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: moved ? 160 : 40, easing: EASE, fill: "backwards" });
      if (e.querySelector(".inn i, .gbar i, .bf i")) growMarks(e, 60);
    });
    el.querySelectorAll<HTMLElement>("[data-tw]").forEach((n) => {
      const old = b.texts.get(n.dataset.tw!);
      // Count to React's value (data-v), not the text on screen, which may be a count still running from a quick earlier pick.
      const to = n.dataset.v ?? n.textContent ?? "";
      if (old && old !== to) tweenText(n, to, old, 420);
    });
  }, [sel, cache]);

  const ranked = heroes.filter((h) => h.parts);
  const groups: [string, PickHero[]][] = [
    ["Ranked", pick.filter((p) => p.group === "ranked")],
    ["Not ranked yet", pick.filter((p) => p.group === "unranked")],
    ["Other industries", pick.filter((p) => p.group === "outside")],
  ];
  const wins = new Map(heroes.map((h) => [h.s, PARTS.filter(([k]) => leaders({ k, label: "", get: (x) => x.parts?.[k] ?? null, show: () => "" }, ranked).has(h.s)).length]));

  return (
    <div ref={root} className="cmpwrap" aria-busy={loading.length > 0}>
      <section className="card sec cpick" aria-labelledby="cp-h">
        <div className="sec-head">
          <div>
            <h2 id="cp-h" className="disp">
              Who&rsquo;s in?
            </h2>
            <p>Up to four heroes. Swap anyone with the menus, and the link changes with you, so you can drop it straight in the group chat.</p>
          </div>
          {ranked.length >= 2 ? (
            <ShareButton
              kind="duel"
              params={{ a: ranked[0].s, b: ranked[1].s }}
              align="end"
              label={ranked.length > 2 ? `Share ${ranked[0].n.split(" ")[0]} vs ${ranked[1].n.split(" ")[0]}` : "Share this"}
              title={`${ranked[0].n} vs ${ranked[1].n}`}
              text={`${ranked[0].n} or ${ranked[1].n}? ${ranked[0].n} ${ranked[0].idx?.toFixed(1)}, ${ranked[1].n} ${ranked[1].idx?.toFixed(1)} on the Tolly Index.`}
            />
          ) : null}
        </div>
        <div className="cslots" role="group" aria-label="Heroes being compared">
          {sel.map((s, i) => {
            const p = pick.find((x) => x.s === s);
            return (
              <div key={s} className={`cslot s-${col(s)}${cache[s] ? "" : " busy"}`} data-k={`slot-${s}`} data-flip={`slot-${s}`}>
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
            // Opens the hero picker straight away (a native menu on phones) instead of adding someone at random.
            <label className="cadd" data-flip="add">
              <span aria-hidden>+</span> Add a hero
              <select
                aria-label="Add a hero"
                value=""
                onChange={(e) => {
                  const s = e.target.value;
                  if (s && !sel.includes(s)) go([...sel, s]);
                }}
              >
                <option value="" disabled>
                  Add a hero
                </option>
                {groups.map(([g, list]) =>
                  list.some((h) => !sel.includes(h.s)) ? (
                    <optgroup key={g} label={g}>
                      {list
                        .filter((h) => !sel.includes(h.s))
                        .map((h) => (
                          <option key={h.s} value={h.s}>
                            {h.rank ? `#${h.rank} ` : ""}
                            {h.n}
                          </option>
                        ))}
                    </optgroup>
                  ) : null,
                )}
              </select>
            </label>
          )}
        </div>
        <div className={`csides n${heroes.length}`} aria-busy={loading.length > 0}>
          {heroes.map((h) => (
            <div key={h.s} className={`cside s-${col(h.s)}`} data-k={`side-${h.s}`} data-flip={`side-${h.s}`}>
              <Face h={h} />
              <div className="cs-t">
                <b>
                  <Link href={`/hero/${h.s}`}>{h.n}</Link>
                </b>
                {h.idx != null ? (
                  <>
                    <strong data-tw={`idx-${h.s}`} data-v={h.idx.toFixed(1)}>
                      {h.idx.toFixed(1)}
                    </strong>
                    <span className="w">
                      No. {h.rank} · wins {wins.get(h.s)} of 5 parts
                    </span>
                  </>
                ) : (
                  <span className="w nr">Not ranked yet</span>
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
              Each part is out of 100, graded against every ranked hero. Longer bar takes the part.
              {heroes.length > ranked.length ? ` ${heroes.filter((h) => !h.parts).map((h) => h.n).join(" and ")} ${heroes.length - ranked.length === 1 ? "isn’t" : "aren’t"} ranked yet, so there are no parts to show for ${heroes.length - ranked.length === 1 ? "him" : "them"}.` : ""}
            </p>
          </div>
        </div>
        {ranked.length === 2 ? (
          <div data-k="parts-two">
            <Butterfly a={ranked[0]} b={ranked[1]} ca={col(ranked[0].s)} cb={col(ranked[1].s)} />
          </div>
        ) : ranked.length > 2 ? (
          <Grouped hs={ranked} slotOf={(h) => col(h.s)} />
        ) : (
          <p className="cempty">This needs two ranked heroes in the ring. Swap one in with the menus above.</p>
        )}
      </section>

      <section className="card sec" id="numbers" aria-labelledby="num-h">
        <div className="sec-head">
          <div>
            <span className="kicker">Scorecard</span>
            <h2 id="num-h" className="disp">
              Every number
            </h2>
            <p>Whoever leads a row gets the mark. Hits means hits, super hits and blockbusters; flops include the disasters nobody wants to bring up.</p>
          </div>
        </div>
        {/* On phones with three or four heroes each number gets its own row: the label on top, one value per hero
            beneath, under a sticky row of names, so every value is on screen without sideways scrolling. */}
        <div className="tblwrap">
          <table className={`sc cmpt n${heroes.length}`} style={{ "--n": heroes.length } as React.CSSProperties}>
            <thead>
              <tr>
                <th className="l">
                  <span className="sr">Number</span>
                </th>
                {heroes.map((h) => (
                  <th key={h.s} className={`s-${col(h.s)}`} data-k={`th-${h.s}`}>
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
                  <Fragment key={m.k}>
                    {m.group ? (
                      <tr className="grp">
                        <td colSpan={heroes.length + 1}>
                          {m.group}
                          <small>each out of 100</small>
                        </td>
                      </tr>
                    ) : null}
                    <tr className="r">
                      <td className="l mk">
                        {m.label}
                        {m.sub && <small>{m.sub}</small>}
                      </td>
                      {heroes.map((h) => (
                        <td key={h.s} className={`s-${col(h.s)}${lead.has(h.s) ? " lead" : ""}`} data-k={`${m.k}-${h.s}`}>
                          <span className="big" data-tw={`${m.k}-${h.s}`} data-v={m.show(h)}>
                            {m.show(h)}
                          </span>
                          {lead.has(h.s) && <span className="sr"> (leads)</span>}
                          {m.note?.(h) && <span className="sub">{m.note(h)}</span>}
                        </td>
                      ))}
                    </tr>
                  </Fragment>
                );
              })}
              <tr className="r">
                <td className="l mk">
                  Last 5<small>newest on the right</small>
                </td>
                {heroes.map((h) => (
                  <td key={h.s} className="l5c" data-k={`l5-${h.s}`}>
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
            <p>{mode === "film" ? "Lined up from each hero’s debut, so the 10th bar is everyone’s 10th film." : "On the calendar, so you can see who ruled which years."} Taller bar, bigger result.</p>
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
        <Reels hs={heroes} mode={mode} col={col} />
      </section>

      <div className="duo">
        <Together hs={heroes} col={col} />
        <Directors hs={heroes} col={col} />
      </div>
    </div>
  );
}

function Butterfly({ a, b, ca, cb }: { a: CHero; b: CHero; ca: string; cb: string }) {
  return (
    <div className="bfly">
      <div className="bf-names">
        <span className={`s-${ca}`}>
          <i className="dotc" aria-hidden />
          {a.n}
        </span>
        <span className={`s-${cb}`}>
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
              {/* Each hero keeps his slot colour on every row (full strength); the winner is marked by weight and a crown. */}
              <div className="row1">
                <span className={`va s-${ca}${lead > 0 ? " lead" : ""}`}>
                  <span data-tw={`pa-${k}`} data-v={va == null ? "—" : va.toFixed(1)}>
                    {va == null ? "—" : va.toFixed(1)}
                  </span>
                  {lead > 0 && <span className="sr"> ({a.n} wins)</span>}
                </span>
                <span className="lb">{l}</span>
                <span className={`vb s-${cb}${lead < 0 ? " lead" : ""}`}>
                  <span data-tw={`pb-${k}`} data-v={vb == null ? "—" : vb.toFixed(1)}>
                    {vb == null ? "—" : vb.toFixed(1)}
                  </span>
                  {lead < 0 && <span className="sr"> ({b.n} wins)</span>}
                </span>
              </div>
              <div className="bf" aria-hidden>
                <span>
                  <i className={`s-${ca}`} style={{ "--w": `${va ?? 0}%` } as React.CSSProperties} />
                </span>
                <span>
                  <i className={`s-${cb}`} style={{ "--w": `${vb ?? 0}%` } as React.CSSProperties} />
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
                <div key={h.s} className={`gbar s-${slotOf(h)}${lead.has(h.s) ? " lead" : ""}`} data-k={`g-${k}-${h.s}`}>
                  <span className="gn">{short(h.n)}</span>
                  <span className="gt">
                    <i style={{ "--w": `${v ?? 0}%` } as React.CSSProperties} />
                  </span>
                  <em data-tw={`g-${k}-${h.s}`} data-v={v == null ? "—" : v.toFixed(1)}>
                    {v == null ? "—" : v.toFixed(1)}
                  </em>
                </div>
              );
            })}
          </li>
        );
      })}
    </ul>
  );
}

function Reels({ hs, mode, col }: { hs: CHero[]; mode: "film" | "year"; col: (s: string) => string }) {
  const max = Math.max(...hs.map((h) => h.career.length), 1);
  const y0 = Math.min(...hs.map((h) => h.career[0]?.y ?? 9999));
  const y1 = Math.max(...hs.map((h) => h.career[h.career.length - 1]?.y ?? 0));
  const years = y1 >= y0 ? Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i) : [];
  const ticks = mode === "film" ? [1, ...[10, 20, 30, 40, 50, 60].filter((t) => t < max - 3), max] : years.filter((y) => y % 5 === 0 || y === y0 || y === y1).filter((y, i, a) => !(y !== y0 && y !== y1 && a.some((z) => z !== y && Math.abs(z - y) < 3 && (z === y0 || z === y1))));
  const bar = (f: CFilm, i: number) => <i key={i} className={`o-${f.o}`} style={{ height: `${barHeight(f)}%` }} data-tip={filmTip(f)} />;
  return (
    <div className="reels">
      {hs.map((h) => (
        <div key={h.s} className={`reel s-${col(h.s)}`} data-k={`reel-${h.s}`}>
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

function Together({ hs, col }: { hs: CHero[]; col: (s: string) => string }) {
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
          <p>{both.length ? (both.length === 1 ? "One film with two of them sharing the lead." : `${both.length} films with two of them sharing the lead.`) : "Never shared a poster as leads. Somebody please book that multistarrer."}</p>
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
                  <i key={i} className={`dotc s-${col(hs[i].s)}`} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Directors({ hs, col }: { hs: CHero[]; col: (s: string) => string }) {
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
          <p>{common.length ? (common.length === 1 ? "One director has worked with more than one of them." : `${common.length} directors have worked with more than one of them.`) : "No director has worked with more than one of them. Separate camps."}</p>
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
                        <span className={`dc s-${col(hs[i].s)}`}>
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
