import type { Outcome } from "@/lib/ledger-types";
import type { HFilm } from "@/lib/home/types";
import { OUT, filmTip, verdictOf } from "@/components/home2/util";

const STUB = "M3 1h24a2 2 0 0 1 2 2v4.2a2.8 2.8 0 0 0 0 5.6V17a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-4.2a2.8 2.8 0 0 0 0-5.6V3a2 2 0 0 1 2-2Z";
const isOpen = (o: Outcome) => o === "unknown" || o === "ott" || o === "recent";

/*
 * Colours: the fill is --c and the letter --tc, both set per result in app/globals.css (.o-*), per theme, so every
 * letter reaches 4.5:1 on its own fill (a dark letter on the light fills, a white one on the deep fills).
 */

/** One cinema ticket stub, coloured by the film's result (hollow and dashed when it is too early to call). */
export function Ticket({ o, tip }: { o: Outcome; tip?: string }) {
  const open = isOpen(o);
  return (
    <svg className={`tk2 o-${o}`} viewBox="0 0 30 20" data-tip={tip} aria-hidden>
      <path d={STUB} fill={open ? "none" : "var(--c)"} stroke="var(--c)" strokeWidth={open ? 1.3 : 0} strokeDasharray={open ? "2.2 1.6" : undefined} />
      <path d="M21.5 3.5v13" stroke={open ? "var(--c)" : "var(--tc)"} strokeOpacity={open ? 1 : 0.5} strokeWidth="1" strokeDasharray="1.6 1.6" />
      <text x="11.5" y="13.8" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="Inter, system-ui, sans-serif" fill={open ? "var(--c)" : "var(--tc)"}>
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
      return `<svg class="tk2 o-${o}" viewBox="0 0 30 20"><path d="${STUB}" fill="${open ? "none" : "var(--c)"}" stroke="var(--c)" stroke-width="${open ? 1.3 : 0}" ${open ? 'stroke-dasharray="2.2 1.6"' : ""}/><path d="M21.5 3.5v13" stroke="${open ? "var(--c)" : "var(--tc)"}" stroke-opacity="${open ? 1 : 0.5}" stroke-width="1" stroke-dasharray="1.6 1.6"/><text x="11.5" y="13.8" text-anchor="middle" font-size="10" font-weight="700" font-family="Inter, system-ui, sans-serif" fill="${open ? "var(--c)" : "var(--tc)"}">${OUT[o]?.[0] ?? "–"}</text></svg>`;
    })
    .join("")}</span>`;
}

/** Every mark, in a fixed order. "Not reported" and "Direct to OTT" share the grey dashed stub. */
export const KEY_ITEMS: { o: Outcome; label: string; also?: Outcome[] }[] = [
  { o: "blockbuster", label: "Blockbuster" },
  { o: "hit", label: "Hit" },
  { o: "average", label: "Average" },
  { o: "flop", label: "Flop" },
  { o: "disaster", label: "Disaster" },
  { o: "recent", label: "New" },
  { o: "unknown", label: "No result / OTT", also: ["ott"] },
];

/**
 * Key to the result marks. Without `present` it shows all seven; with it, only the marks that appear in that table
 * (always in the same order), so every letter on the page has its entry and nothing else.
 * Backward compatible: <TicketKey /> still works everywhere.
 */
export function TicketKey({ present, className = "" }: { present?: readonly Outcome[]; className?: string }) {
  const has = present ? new Set(present) : null;
  const items = has ? KEY_ITEMS.filter((k) => has.has(k.o) || k.also?.some((a) => has.has(a))) : KEY_ITEMS;
  if (!items.length) return null;
  return (
    <div className={`key${items.length > 4 ? " key-g" : ""} ${className}`} role="list" aria-label="Key to the result marks">
      {items.map((k) => (
        <span key={k.o} role="listitem">
          <Ticket o={k.o} />
          {k.label}
        </span>
      ))}
    </div>
  );
}
