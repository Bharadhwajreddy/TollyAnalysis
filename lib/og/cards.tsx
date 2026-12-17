import "server-only";
import type { CalledCardData, CardHero, PollCardData } from "@/lib/og/data";
import { C, Face, Frame, RES, Ticket, body, disp, fmt1, pctOf } from "@/lib/og/kit";
import { CALLS, CALL_LABEL } from "@/lib/poll-game";
import type { Prediction } from "@/lib/polls-shared";
import type { PartKey } from "@/lib/home/types";
import { SITE_HOST, type CardSize } from "@/lib/og/site";

const PARTS: [PartKey, string][] = [
  ["boxoffice", "Box office"],
  ["audience", "Audience"],
  ["recent", "Form"],
  ["fame", "Fame"],
  ["career", "Career"],
];

const CALL_C: Record<Prediction, string> = { blockbuster: RES.blockbuster.c, hit: RES.hit.c, average: RES.average.c, flop: RES.flop.c };

const day = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Date not locked");

/* ───────────── (a) head to head ───────────── */

export function duelOutcome(a: CardHero, b: CardHero) {
  const rows = PARTS.map(([k, l]) => ({ k, l, a: a.parts[k], b: b.parts[k] }));
  const wa = rows.filter((r) => r.a != null && r.b != null && r.a > r.b).length;
  const wb = rows.filter((r) => r.a != null && r.b != null && r.b > r.a).length;
  // Parts won decide it; level on parts, the Tolly Index breaks the tie.
  const winner = wa !== wb ? (wa > wb ? a : b) : (a.idx ?? 0) !== (b.idx ?? 0) ? ((a.idx ?? 0) > (b.idx ?? 0) ? a : b) : null;
  return { rows, wa, wb, winner };
}

export function DuelCard({ a, b, size }: { a: CardHero; b: CardHero; size: CardSize }) {
  const story = size === "story";
  const { rows, wa, wb, winner } = duelOutcome(a, b);
  const verdict = winner ? `${winner.n} takes it, ${Math.max(wa, wb)}–${Math.min(wa, wb)}` : "Dead heat. The fight goes on.";
  const face = story ? 250 : 150;
  const side = (h: CardHero, col: string, w: number, right: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start", width: story ? 400 : 270 }}>
      <Face src={h.photo} name={h.n} size={face} ring={col} ringW={story ? 8 : 6} />
      <span style={disp(story ? 58 : 40, { marginTop: story ? 20 : 10, textAlign: right ? "right" : "left" })}>{h.n}</span>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 6 }}>
        <span style={disp(story ? 96 : 60, { color: col })}>{fmt1(h.idx)}</span>
        <span style={body(story ? 22 : 16, { color: C.soft })}>{h.rank ? `No. ${h.rank} · wins ${w}` : `wins ${w}`}</span>
      </div>
    </div>
  );
  const bars = (
    <div style={{ display: "flex", flexDirection: "column", gap: story ? 22 : 9, marginTop: story ? 36 : 0 }}>
      {rows.map((r) => {
        const lead = r.a != null && r.b != null ? Math.sign(r.a - r.b) : 0;
        const barW = story ? 380 : 190;
        return (
          <div key={r.k} style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={disp(story ? 40 : 26, { color: C.a, opacity: lead > 0 ? 1 : 0.72 })}>{fmt1(r.a)}</span>
              <span style={disp(story ? 28 : 19, { color: C.soft, letterSpacing: "0.08em", fontWeight: 600 })}>{r.l}</span>
              <span style={disp(story ? 40 : 26, { color: C.b, opacity: lead < 0 ? 1 : 0.72 })}>{fmt1(r.b)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              <div style={{ display: "flex", width: barW, height: story ? 14 : 9, background: C.rule, borderRadius: 8, justifyContent: "flex-end" }}>
                <div style={{ display: "flex", width: Math.round(((r.a ?? 0) / 100) * barW), height: "100%", background: C.a, borderRadius: 8 }} />
              </div>
              <div style={{ display: "flex", width: barW, height: story ? 14 : 9, background: C.rule, borderRadius: 8 }}>
                <div style={{ display: "flex", width: Math.round(((r.b ?? 0) / 100) * barW), height: "100%", background: C.b, borderRadius: 8 }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
  const facts = (h: CardHero, right: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start", gap: 10 }}>
      <span style={body(22, { color: C.soft })}>
        {h.judged ? `${pctOf(h.hits, h.judged)} hits · ${h.hits} of ${h.judged}` : "No results yet"}
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        {h.last5.map((f, i) => (
          <Ticket key={i} o={f.o} w={62} h={42} />
        ))}
      </div>
    </div>
  );
  if (story)
    return (
      <Frame size={size} kicker="Head to head">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {side(a, C.a, wa, false)}
          <span style={disp(64, { color: C.faint, marginTop: 100 })}>vs</span>
          {side(b, C.b, wb, true)}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 34, background: C.panel, borderRadius: 18, padding: "18px 24px" }}>
          <span style={disp(50, { color: C.gold })}>{verdict}</span>
        </div>
        {bars}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto" }}>
          {facts(a, false)}
          {facts(b, true)}
        </div>
      </Frame>
    );
  return (
    <Frame size={size} kicker="Head to head">
      <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center", gap: 20 }}>
        {side(a, C.a, wa, false)}
        <div style={{ display: "flex", flexDirection: "column", width: 400, gap: 14 }}>
          <span style={disp(34, { color: C.gold, textAlign: "center", justifyContent: "center" })}>{verdict}</span>
          {bars}
        </div>
        {side(b, C.b, wb, true)}
      </div>
    </Frame>
  );
}

/* ───────────── (b) a hero's last five ───────────── */

export function HeroCard({ h, size }: { h: CardHero; size: CardSize }) {
  const story = size === "story";
  const hits = h.last5.filter((f) => f.o === "hit" || f.o === "blockbuster").length;
  const line = h.last5.length ? `${hits} of his last ${h.last5.length} were hits` : "No films on record yet";
  const head = (
    <div style={{ display: "flex", alignItems: "center", gap: story ? 36 : 24 }}>
      <Face src={h.photo} name={h.n} size={story ? 220 : 150} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <span style={disp(story ? 84 : 58)}>{h.n}</span>
        <span style={body(story ? 28 : 20, { color: C.soft, marginTop: 10 })}>{h.rank && h.idx != null ? `No. ${h.rank} on the Tolly Index · ${fmt1(h.idx)}` : "Not ranked on the Tolly Index yet"}</span>
        <span style={disp(story ? 44 : 32, { color: C.gold, marginTop: 14 })}>{line}</span>
      </div>
    </div>
  );
  if (story)
    return (
      <Frame size={size} kicker="Last five Fridays">
        {head}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 44 }}>
          {h.last5.map((f, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, background: C.panel, borderRadius: 18, padding: "16px 22px", borderLeft: `10px solid ${RES[f.o].c}` }}>
              <Ticket o={f.o} w={110} h={74} />
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <span style={disp(46, { lineHeight: 1 })}>{f.t}</span>
                <span style={body(24, { color: C.faint, marginTop: 4 })}>{String(f.y)}</span>
              </div>
              <span style={disp(42, { color: RES[f.o].c })}>{f.label}</span>
            </div>
          ))}
        </div>
        <span style={body(22, { color: C.faint, marginTop: "auto" })}>Oldest at the top, newest at the bottom. Verdicts are checked by our editors.</span>
      </Frame>
    );
  return (
    <Frame size={size} kicker="Last five Fridays">
      {head}
      <div style={{ display: "flex", gap: 14, marginTop: "auto" }}>
        {h.last5.map((f, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", flex: 1, background: C.panel, borderRadius: 14, padding: 14, borderTop: `8px solid ${RES[f.o].c}` }}>
            <Ticket o={f.o} w={70} h={46} />
            <span style={disp(26, { marginTop: 10, lineHeight: 1 })}>{f.t.length > 22 ? `${f.t.slice(0, 21)}…` : f.t}</span>
            <span style={disp(24, { color: RES[f.o].c, marginTop: 6 })}>{f.label}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ───────────── (c) the top five ───────────── */

export function Top5Card({ heroes, size }: { heroes: CardHero[]; size: CardSize }) {
  const story = size === "story";
  const order = [3, 1, 0, 2, 4].filter((i) => heroes[i]);
  const step = story ? [300, 380, 460, 340, 260] : [110, 150, 190, 130, 90];
  const faceS = story ? [140, 160, 196, 150, 130] : [90, 104, 124, 98, 86];
  return (
    <Frame size={size} kicker="Top five, Tolly Index">
      <span style={disp(story ? 92 : 54, { lineHeight: 0.95 })}>Who is Tollywood&rsquo;s biggest hero?</span>
      {story ? <span style={body(28, { color: C.soft, marginTop: 18 })}>Every film since 2000, hit or flop, adds up to one score per hero.</span> : null}
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end", justifyContent: "space-between", gap: story ? 14 : 16, marginTop: story ? 30 : 10 }}>
        {order.map((i, k) => {
          const h = heroes[i];
          const first = i === 0;
          return (
            <div key={h.s} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
              <Face src={h.photo} name={h.n} size={faceS[k]} ring={first ? C.gold : C.goldSoft} ringW={first ? 8 : 5} />
              <span style={disp(story ? (first ? 40 : 32) : first ? 28 : 22, { textAlign: "center", marginTop: 10, justifyContent: "center", lineHeight: 1 })}>{h.n}</span>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: "100%",
                  height: step[k],
                  marginTop: 12,
                  borderRadius: "16px 16px 0 0",
                  background: first ? "linear-gradient(180deg, #e8b84a, #b8862a)" : "rgba(248,236,238,0.12)",
                  paddingTop: story ? 18 : 8,
                }}
              >
                <span style={disp(story ? 80 : 44, { color: first ? "#2c0a17" : C.gold })}>{String(h.rank)}</span>
                <span style={disp(story ? 44 : 26, { color: first ? "#2c0a17" : C.ink, marginTop: 6 })}>{fmt1(h.idx)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}

/* ───────────── (d) poll results ───────────── */

export function PollCard({ p, size }: { p: PollCardData; size: CardSize }) {
  const story = size === "story";
  const top = CALLS.reduce<Prediction | null>((best, k) => (p.counts[k] > (best ? p.counts[best] : 0) ? k : best), null);
  const bars = (
    <div style={{ display: "flex", flexDirection: "column", gap: story ? 26 : 10, marginTop: story ? 48 : 14 }}>
      {[...CALLS].reverse().map((k) => {
        const share = p.total ? p.counts[k] / p.total : 0;
        const settled = p.verdict === k;
        return (
          <div key={k} style={{ display: "flex", flexDirection: "column", background: C.panel, borderRadius: 16, padding: story ? "22px 26px" : "8px 16px", border: settled ? `3px solid ${C.gold}` : "3px solid transparent" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={disp(story ? 46 : 28, { color: k === top ? C.ink : C.soft })}>
                {CALL_LABEL[k]}
                {settled ? " · the verdict" : ""}
              </span>
              <span style={disp(story ? 56 : 32, { color: CALL_C[k] })}>{p.total ? `${Math.round(share * 100)}%` : "0%"}</span>
            </div>
            <div style={{ display: "flex", height: story ? 16 : 8, background: C.rule, borderRadius: 10, marginTop: story ? 10 : 5 }}>
              <div style={{ display: "flex", width: `${Math.round(share * 100)}%`, height: "100%", background: CALL_C[k], borderRadius: 10 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
  const sub = p.verdict
    ? `The verdict is in: ${CALL_LABEL[p.verdict]}.`
    : p.total
      ? `${p.total.toLocaleString("en-IN")} ${p.total === 1 ? "call" : "calls"} so far. Verdict pending.`
      : "No calls yet. Be the first to call it.";
  return (
    <Frame size={size} kicker="Hit or flop? Fans call it" foot="Make your call before Friday. Right calls score points on the callers’ table.">
      <div style={{ display: "flex", flexDirection: story ? "column" : "row", gap: story ? 0 : 36, flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", width: story ? "100%" : 460 }}>
          <span style={disp(story ? 110 : 64)}>{p.title}</span>
          <span style={body(story ? 30 : 20, { color: C.soft, marginTop: 12 })}>
            {day(p.date)}
            {p.heroes.length ? ` · ${p.heroes.slice(0, 2).join(" & ")}` : ""}
          </span>
          <span style={disp(story ? 44 : 30, { color: C.gold, marginTop: story ? 22 : 18 })}>{sub}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{bars}</div>
        {story ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 28, background: C.gold, color: "#2c0a17", borderRadius: 18, padding: "22px 28px" }}>
            <span style={disp(44)}>{p.verdict ? "Who called it right?" : "What’s your call?"}</span>
            <span style={body(26, { fontWeight: 600 })}>{`${SITE_HOST}/calls`}</span>
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

/* ───────────── bonus: I called it ───────────── */

export function CalledCard({ d, size }: { d: CalledCardData; size: CardSize }) {
  const story = size === "story";
  const who = d.nickname ?? "A sharp caller";
  return (
    <Frame size={size} kicker="You called it" foot="Call every big Friday release before it opens. Right calls score points.">
      <div style={{ display: "flex", flexDirection: story ? "column" : "row", gap: story ? 0 : 40, flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", width: story ? "100%" : 520 }}>
          <span style={disp(story ? 64 : 44, { color: C.soft })}>{who}</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 10 }}>
            <span style={disp(story ? 260 : 150, { color: C.gold, lineHeight: 0.85 })}>{`${d.right}/${d.settled}`}</span>
          </div>
          <span style={disp(story ? 50 : 34, { marginTop: 8 })}>calls right</span>
          <div style={{ display: "flex", gap: 28, marginTop: story ? 26 : 16 }}>
            <span style={body(story ? 28 : 20, { color: C.soft })}>{`${d.points} points`}</span>
            <span style={body(story ? 28 : 20, { color: C.soft })}>{`Best streak ${d.best}`}</span>
            {d.pending ? <span style={body(story ? 28 : 20, { color: C.soft })}>{`${d.pending} waiting`}</span> : null}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: story ? 16 : 10, marginTop: story ? 44 : 0, flex: 1 }}>
          {d.recent.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, background: C.panel, borderRadius: 16, padding: story ? "16px 22px" : "10px 16px" }}>
              <span style={disp(story ? 30 : 22, { color: c.right ? "#7fd6a0" : "#f28b7c", width: story ? 110 : 76 })}>{c.right ? "Right" : "Missed"}</span>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <span style={disp(story ? 40 : 26, { lineHeight: 1 })}>{c.title}</span>
                <span style={body(story ? 22 : 16, { color: C.faint, marginTop: 4 })}>{`Called ${CALL_LABEL[c.call]} · it was ${CALL_LABEL[c.verdict]}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/** When the card cannot be found (unknown hero or poll): still a branded image, never a broken preview. */
export function MissingCard({ size }: { size: CardSize }) {
  return (
    <Frame size={size} kicker="Tollywood Analysis">
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <span style={disp(size === "story" ? 110 : 70)}>This show got cancelled.</span>
        <span style={body(size === "story" ? 32 : 22, { color: C.soft, marginTop: 20 })}>No card lives at this address. The rankings, the head to head and the Friday polls are one tap away.</span>
      </div>
    </Frame>
  );
}
