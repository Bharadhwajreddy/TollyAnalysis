"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Seg } from "@/components/home2/seg";
import { Ticket } from "@/components/home2/tickets";
import { EASE, motionOK } from "@/components/home2/util";
import type { Outcome } from "@/lib/ledger-types";

export interface FilmRow {
  s: string;
  t: string;
  y: number;
  o: Outcome;
  verdict: string;
  gross: string;
  budget: string;
  sc: number | null;
  d: string | null;
  ds: string | null;
  co: { s: string; n: string }[];
  /** Where the result comes from (the annexure's evidence column). */
  src?: { label: string; url: string | null } | null;
}

function Source({ src }: { src: FilmRow["src"] }) {
  if (!src) return <span className="muted">–</span>;
  return src.url ? (
    <a href={src.url} target="_blank" rel="noopener noreferrer nofollow">
      {src.label} ↗
    </a>
  ) : (
    <>{src.label}</>
  );
}

/** A range ("₹612–702 cr") may break after its dash on a narrow phone, never inside a figure. */
function Range({ v }: { v: string }) {
  const i = v.indexOf("–");
  if (i < 0) return <>{v}</>;
  return (
    <>
      <span className="nw">{v.slice(0, i + 1)}</span>
      <wbr />
      <span className="nw">{v.slice(i + 1)}</span>
    </>
  );
}

type Filter = "all" | "hits" | "flops" | "none";
const IN: Record<Filter, (o: Outcome) => boolean> = {
  all: () => true,
  hits: (o) => o === "hit" || o === "blockbuster",
  flops: (o) => o === "flop" || o === "disaster",
  none: (o) => o === "unknown" || o === "ott",
};

/** Every film as lead, newest first, in the scorecard table, with a sliding filter. */
export function FilmsCard({ rows, name, evidence = false }: { rows: FilmRow[]; name: string; evidence?: boolean }) {
  const [f, setF] = useState<Filter>("all");
  const body = useRef<HTMLTableSectionElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  /** Before a filter change: where the control sat, how tall the table was and which rows were showing. */
  const before = useRef<{ top: number; h: number; keys: Set<string> } | null>(null);
  const count = (k: Filter) => rows.filter((r) => IN[k](r.o)).length;
  const opts = [
    { k: "all" as const, label: "All" },
    { k: "hits" as const, label: "Hits" },
    { k: "flops" as const, label: "Flops" },
    { k: "none" as const, label: "Not reported" },
  ].filter((o) => o.k === "all" || count(o.k) > 0);
  const list = [...rows].reverse().filter((r) => IN[f](r.o));

  /*
   * The filter control stays where it is under the finger (one scroll correction, in the same frame), the
   * table folds to its new height from the bottom, rows that stay never blink, and only new rows fade in.
   */
  useLayoutEffect(() => {
    const b = before.current;
    before.current = null;
    if (!b || !bar.current || !wrap.current || !body.current) return;
    const dy = bar.current.getBoundingClientRect().top - b.top;
    if (Math.abs(dy) > 0.5) window.scrollBy({ top: dy, behavior: "instant" });
    if (!motionOK()) return;
    const h = wrap.current.offsetHeight;
    if (h !== b.h) wrap.current.animate([{ height: `${b.h}px`, overflow: "hidden" }, { height: `${h}px`, overflow: "hidden" }], { duration: 280, easing: EASE });
    body.current.querySelectorAll<HTMLElement>("tr[data-k]").forEach((tr) => {
      if (!b.keys.has(tr.dataset.k!)) tr.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, easing: EASE });
    });
  }, [f]);

  return (
    <>
      <div className="ix-bar" ref={bar}>
        <Seg
          options={opts}
          value={f}
          onChange={(k) => {
            if (bar.current && wrap.current && body.current)
              before.current = {
                top: bar.current.getBoundingClientRect().top,
                h: wrap.current.offsetHeight,
                keys: new Set([...body.current.querySelectorAll<HTMLElement>("tr[data-k]")].map((tr) => tr.dataset.k!)),
              };
            setF(k);
          }}
          radio
          label={`Filter ${name}’s films`}
          className="fchips"
        />
        <span className="fcount" aria-live="polite">
          {f === "all" ? `${rows.length} films` : `${list.length} of ${rows.length} films`}
        </span>
      </div>
      <div className="tblwrap fc-wrap" ref={wrap}>
        <table className="sc films2">
          <thead>
            <tr>
              <th className="l">Film</th>
              <th className="hide-m">Year</th>
              <th className="l">Result</th>
              <th>
                Gross<small>reported</small>
              </th>
              <th className="hide-m fb-bud">Budget</th>
              <th className="hide-m" title="Our 0–100 score for how audiences took the film. Collections don’t count">
                Film score
              </th>
              <th className="l hide-m">{evidence ? "Result from" : "Director"}</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {!list.length && (
              <tr>
                <td colSpan={7} className="l empty">
                  {f === "hits" ? "No hit on the record yet. The fans are still waiting for that Friday." : f === "flops" ? "Not one flop on the record. Very nice." : "Every film here has a verdict. Nothing missing."}
                </td>
              </tr>
            )}
            {list.map((r) => (
              <tr key={r.s} className="r" data-k={r.s}>
                <td className="l ft">
                  <Link className="nmlink" href={`/film/${r.s}`}>
                    {r.t}
                  </Link>
                  <span className="sub">
                    <span className="show-m">{r.y}</span>
                    {r.co.length > 0 && (
                      <>
                        <span className="show-m"> · </span>
                        with{" "}
                        {r.co.map((c, i) => (
                          <span key={c.s}>
                            {i > 0 && ", "}
                            <Link href={`/hero/${c.s}`}>{c.n}</Link>
                          </span>
                        ))}
                      </>
                    )}
                    {evidence && r.src ? (
                      <span className="show-m">
                        {" "}
                        · <Source src={r.src} />
                      </span>
                    ) : null}
                    {r.d && !evidence && (
                      <span className="show-m">
                        {" "}
                        · dir. {r.ds ? <Link href={`/director/${r.ds}`}>{r.d}</Link> : r.d}
                      </span>
                    )}
                  </span>
                </td>
                <td className="hide-m">
                  <span className="big">{r.y}</span>
                </td>
                <td className="l">
                  <span className="res">
                    <Ticket o={r.o} />
                    <span>{r.verdict}</span>
                  </span>
                </td>
                <td className="gcell">
                  <span className="big">
                    <Range v={r.gross} />
                  </span>
                </td>
                <td className="hide-m fb-bud">{r.budget}</td>
                <td className="hide-m">
                  {r.sc == null ? (
                    <span className="muted">–</span>
                  ) : (
                    <span className="scbar">
                      <span className="track">
                        <i style={{ "--w": `${r.sc}%` } as React.CSSProperties} />
                      </span>
                      <b>{r.sc.toFixed(1)}</b>
                    </span>
                  )}
                </td>
                <td className="l hide-m dcell">{evidence ? <Source src={r.src} /> : r.d ? r.ds ? <Link href={`/director/${r.ds}`}>{r.d}</Link> : r.d : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
