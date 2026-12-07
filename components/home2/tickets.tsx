import type { Outcome } from "@/lib/ledger-types";
import type { HFilm } from "@/lib/home/types";
import { OUT, filmTip, verdictOf } from "@/components/home2/util";

const STUB = "M3 1h24a2 2 0 0 1 2 2v4.2a2.8 2.8 0 0 0 0 5.6V17a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-4.2a2.8 2.8 0 0 0 0-5.6V3a2 2 0 0 1 2-2Z";
const isOpen = (o: Outcome) => o === "unknown" || o === "ott" || o === "recent";

/** One cinema ticket stub, coloured by the film's result (hollow and dashed when it is too early to call). */
export function Ticket({ o, tip }: { o: Outcome; tip?: string }) {
  const open = isOpen(o);
  return (
    <svg className={`tk2 o-${o}`} viewBox="0 0 30 20" data-tip={tip} aria-hidden>
      <path d={STUB} fill={open ? "none" : "var(--c)"} stroke="var(--c)" strokeWidth={open ? 1.3 : 0} strokeDasharray={open ? "2.2 1.6" : undefined} />
      <path d="M21.5 3.5v13" stroke={open ? "var(--c)" : "rgb(255 255 255/.55)"} strokeWidth="1" strokeDasharray="1.6 1.6" />
      <text x="11.5" y="13.8" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="Inter, system-ui, sans-serif" fill={open ? "var(--c)" : "#fff"}>
        {OUT[o][0]}
      </text>
    </svg>
  );
}

/** A hero's (or director's) last films as tickets, newest on the right. */
export function Tickets({ list, label = "Last films", tips = true }: { list: HFilm[]; label?: string; tips?: boolean }) {
  if (!list.length) return <span style={{ color: "var(--muted)" }}>—</span>;
  return (
    <span className="tix" role="img" aria-label={`${label}: ${list.map((f) => `${f.t} ${verdictOf(f)}`).join(", ")}`}>
      {list.map((f, i) => (
        <Ticket key={`${f.t}-${i}`} o={f.o} tip={tips ? filmTip(f) : undefined} />
      ))}
    </span>
  );
}

/** The same tickets as an HTML string, for the shared tooltip (values are escaped). */
export function ticketsHTML(outcomes: Outcome[]): string {
  return `<span class="tix">${outcomes
    .map((o) => {
      const open = isOpen(o);
      return `<svg class="tk2 o-${o}" viewBox="0 0 30 20"><path d="${STUB}" fill="${open ? "none" : "var(--c)"}" stroke="var(--c)" stroke-width="${open ? 1.3 : 0}" ${open ? 'stroke-dasharray="2.2 1.6"' : ""}/><path d="M21.5 3.5v13" stroke="${open ? "var(--c)" : "rgb(255 255 255/.55)"}" stroke-width="1" stroke-dasharray="1.6 1.6"/><text x="11.5" y="13.8" text-anchor="middle" font-size="10" font-weight="700" font-family="Inter, system-ui, sans-serif" fill="${open ? "var(--c)" : "#fff"}">${OUT[o]?.[0] ?? "–"}</text></svg>`;
    })
    .join("")}</span>`;
}

/** Key to the result marks. */
export function TicketKey() {
  const items: [Outcome, string][] = [
    ["blockbuster", "Blockbuster"],
    ["hit", "Hit"],
    ["average", "Average"],
    ["flop", "Flop"],
    ["recent", "New"],
  ];
  return (
    <div className="key" aria-label="Key to the result marks">
      {items.map(([o, l]) => (
        <span key={o}>
          <Ticket o={o} />
          {l}
        </span>
      ))}
    </div>
  );
}
