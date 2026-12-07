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
}

type Filter = "all" | "hits" | "flops" | "none";
const IN: Record<Filter, (o: Outcome) => boolean> = {
  all: () => true,
  hits: (o) => o === "hit" || o === "blockbuster",
  flops: (o) => o === "flop" || o === "disaster",
  none: (o) => o === "unknown" || o === "ott",
};

/** Every film as lead, newest first, in the scorecard table, with a sliding filter. */
export function FilmsCard({ rows, name }: { rows: FilmRow[]; name: string }) {
  const [f, setF] = useState<Filter>("all");
  const body = useRef<HTMLTableSectionElement>(null);
  const changed = useRef(false);
  const count = (k: Filter) => rows.filter((r) => IN[k](r.o)).length;
  const opts = [
    { k: "all" as const, label: "All" },
    { k: "hits" as const, label: "Hits" },
    { k: "flops" as const, label: "Flops" },
    { k: "none" as const, label: "Not reported" },
  ].filter((o) => o.k === "all" || count(o.k) > 0);
  const list = [...rows].reverse().filter((r) => IN[f](r.o));

  useLayoutEffect(() => {
    if (!changed.current || !body.current || !motionOK()) return;
    changed.current = false;
    [...body.current.querySelectorAll("tr")].forEach((tr, i) =>
      tr.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: Math.min(i, 14) * 22, easing: EASE, fill: "backwards" }),
    );
  }, [f]);

  return (
    <>
      <div className="ix-bar">
        <Seg
          options={opts}
          value={f}
          onChange={(k) => {
            changed.current = true;
            setF(k);
          }}
          radio
          label={`Filter ${name}'s films`}
          className="fchips"
        />
        <span className="fcount" aria-live="polite">
          {f === "all" ? `${rows.length} films` : `${list.length} of ${rows.length} films`}
        </span>
      </div>
      <div className="tblwrap">
        <table className="sc films2">
          <thead>
            <tr>
              <th className="l">Film</th>
              <th className="hide-m">Year</th>
              <th className="l">Result</th>
              <th>
                Gross<small>reported</small>
              </th>
              <th className="hide-m">Budget</th>
              <th className="hide-m" title="Our 0–100 score from how audiences took the film">
                Film score
              </th>
              <th className="l hide-m">Director</th>
            </tr>
          </thead>
          <tbody ref={body}>
            {!list.length && (
              <tr>
                <td colSpan={7} className="l empty">
                  None of his films {f === "hits" ? "is a hit" : f === "flops" ? "flopped" : "is missing a result"}. Nice.
                </td>
              </tr>
            )}
            {list.map((r) => (
              <tr key={r.s} className="r">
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
                    {r.d && (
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
                <td>
                  <span className="big">{r.gross}</span>
                </td>
                <td className="hide-m">{r.budget}</td>
                <td className="hide-m">
                  {r.sc == null ? (
                    <span className="muted">—</span>
                  ) : (
                    <span className="scbar">
                      <span className="track">
                        <i style={{ "--w": `${r.sc}%` } as React.CSSProperties} />
                      </span>
                      <b>{r.sc.toFixed(1)}</b>
                    </span>
                  )}
                </td>
                <td className="l hide-m dcell">{r.d ? r.ds ? <Link href={`/director/${r.ds}`}>{r.d}</Link> : r.d : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
