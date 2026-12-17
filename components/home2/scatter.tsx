"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Seg } from "@/components/home2/seg";
import { DUR, anim, initials, motionOK, pct } from "@/components/home2/util";
import type { HPoint } from "@/lib/home/types";

type Mode = "sf" | "lf";
const MODES = [
  { k: "sf", label: "Hit % vs. films" },
  { k: "lf", label: "Loved vs. followed" },
] as const;

type Form = "in" | "steady" | "out" | "new";
export const FORMS: { k: Form; label: string; sub: string; color: string }[] = [
  { k: "in", label: "In form", sub: "4–5 hits", color: "var(--form-in)" },
  { k: "steady", label: "Steady", sub: "2–3 hits", color: "var(--form-steady)" },
  { k: "out", label: "Out of form", sub: "0–1 hits", color: "var(--form-out)" },
  { k: "new", label: "Too new", sub: "under 3 results", color: "var(--form-new)" },
];
export const formOf = (p: { form: number; formN: number }): Form => (p.formN < 3 ? "new" : p.form >= 4 ? "in" : p.form >= 2 ? "steady" : "out");

const LABEL = new Set(["Nani", "Venkatesh", "Nagarjuna", "Ravi Teja", "Allari Naresh", "Jr NTR", "Prabhas", "Mahesh Babu", "Allu Arjun", "Pawan Kalyan", "Vijay", "Chiranjeevi"]);

export function Scatter({ points }: { points: HPoint[] }) {
  const [mode, setMode] = useState<Mode>("sf");
  /** Phones: the hero picked in "Spot your hero" stays a labelled face among the small dots. */
  const [pin, setPin] = useState("");
  const [leaving, setLeaving] = useState<{ p: HPoint; x: number; y: number }[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const prev = useRef<Set<string> | null>(null);
  const sf = mode === "sf";
  const rate = (p: HPoint) => (p.judged ? p.hits / p.judged : 0);
  const inView = useCallback((m: Mode) => points.filter((p) => (m === "sf" ? p.judged >= 5 : p.rank !== null && p.filmScore !== null && p.fame !== null)), [points]);
  const pts = inView(mode);
  const xmax = sf ? 60 : 100;
  const ymin = sf ? 0 : 30;
  const X = (v: number) => (v / xmax) * 100;
  const Y = (v: number) => ((v - ymin) / (100 - ymin)) * 100;
  const yt = sf ? [0, 20, 40, 60, 80, 100] : [30, 50, 70, 90];
  const xt = sf ? [0, 20, 40, 60] : [0, 25, 50, 75, 100];
  const pos = (p: HPoint): [number, number] => {
    const x = sf ? p.films : (p.fame as number);
    const y = sf ? rate(p) * 100 : (p.filmScore as number);
    return [X(Math.min(x, xmax)), Y(Math.max(ymin, y))];
  };
  const tipOf = (p: HPoint) => {
    const f = formOf(p);
    const form = f === "new" ? "too new to call his form" : `${FORMS.find((x) => x.k === f)!.label.toLowerCase()}: ${p.form} ${p.form === 1 ? "hit" : "hits"} in his last ${p.formN}`;
    return `${p.n}: ${sf ? `${p.films} films · ${pct(rate(p))} hits` : `film score ${p.filmScore?.toFixed(1)} · fame ${Math.round(p.fame ?? 0)}`} · ${form}`;
  };

  const change = (m: Mode) => {
    const next = new Set(inView(m).map((p) => p.s));
    prev.current = new Set(pts.map((p) => p.s));
    setLeaving(pts.filter((p) => !next.has(p.s)).map((p) => { const [x, y] = pos(p); return { p, x, y }; }));
    setMode(m);
  };
  useEffect(() => {
    if (!leaving.length) return;
    const t = setTimeout(() => setLeaving([]), motionOK() ? DUR.base : 0);
    return () => clearTimeout(t);
  }, [leaving]);
  // Dots that join the view pop in; dots in both views glide (CSS transition on left/bottom).
  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = null;
    if (!before || !box.current) return;
    let i = 0;
    box.current.querySelectorAll<HTMLElement>(".pdot[data-s]").forEach((b) => {
      if (before.has(b.dataset.s!) || b.classList.contains("gone")) return;
      anim(b, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { duration: DUR.base, delay: DUR.fast + (i++ % 10) * 15, fill: "backwards" });
    });
  }, [mode]);

  /* Desktop labels: try right, left, above, below, and skip the side that hits another label or the chart edge. */
  const placeLabels = useCallback(() => {
    const pb = box.current;
    if (!pb) return;
    // The picked hero (phones) is placed first, so the fixed names work around him and not the other way round.
    const labs = [...pb.querySelectorAll<HTMLElement>(".pdot:not(.gone) .lab")].filter((l) => l.offsetWidth > 0).sort((x, y) => Number(y.parentElement!.classList.contains("pin")) - Number(x.parentElement!.classList.contains("pin")));
    if (!labs.length) return;
    const bx = pb.getBoundingClientRect();
    const placed: DOMRect[] = [];
    const dots = [...pb.querySelectorAll<HTMLElement>(".pdot:not(.gone)")].map((d) => [d, d.getBoundingClientRect()] as const);
    const ov = (r: DOMRect, p: DOMRect) => Math.max(0, Math.min(r.right, p.right) - Math.max(r.left, p.left)) * Math.max(0, Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top));
    const cost = (r: DOMRect, own: Element) => (r.left < bx.left - 30 || r.right > bx.right + 4 || r.top < bx.top - 4 ? 1e6 : 0) + placed.reduce((a, p) => a + ov(r, p) * 6, 0) + dots.reduce((a, [d, p]) => a + (d === own ? 0 : ov(r, p)), 0);
    labs.forEach((l) => {
      const own = l.parentElement as HTMLElement;
      own.classList.add("has-lab");
      let best: [string, number, DOMRect] | null = null;
      for (const c of ["", "l", "t", "b"]) {
        l.className = `lab${c ? ` ${c}` : ""}`;
        const r = l.getBoundingClientRect();
        const k = cost(r, own);
        if (!best || k < best[1]) best = [c, k, r];
        if (k === 0) break;
      }
      l.className = `lab${best![0] ? ` ${best![0]}` : ""}`;
      placed.push(best![2]);
    });
    // Phones: the hero picked in "Spot your hero" wins; a fixed name his face or name would cover steps aside.
    if (!pb.querySelector(".pdot.tipon")) pb.querySelectorAll(".pdot.lab-off").forEach((d) => d.classList.remove("lab-off"));
    const pin = pb.querySelector<HTMLElement>(".pdot.pin");
    const pinLab = pin?.querySelector<HTMLElement>(".lab");
    if (pin && pinLab) {
      const mine = [pin.getBoundingClientRect(), pinLab.getBoundingClientRect()];
      labs.forEach((l) => {
        const own = l.parentElement as HTMLElement;
        if (own === pin) return;
        const r = l.getBoundingClientRect();
        own.classList.toggle("lab-off", mine.some((m) => ov(r, m) > 0));
      });
    }
  }, []);
  /* A tapped (or focused) face shows its name: give that name the clearest side, and hide any fixed name that would
     touch it or sits within 40px of the face, until the face is let go. */
  useEffect(() => {
    const pb = box.current;
    if (!pb) return;
    let busy = false;
    const sync = () => {
      if (busy) return;
      busy = true;
      pb.querySelectorAll(".pdot.lab-off").forEach((d) => d.classList.remove("lab-off"));
      const on = pb.querySelector<HTMLElement>(".pdot.tipon");
      const lab = on?.querySelector<HTMLElement>(".lab");
      if (on && lab) {
        const c = on.getBoundingClientRect();
        const cx = c.left + c.width / 2;
        const cy = c.top + c.height / 2;
        const bx = pb.getBoundingClientRect();
        const others = [...pb.querySelectorAll<HTMLElement>(".pdot:not(.gone)")].filter((d) => d !== on);
        const ov = (r: DOMRect, q: DOMRect) => Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left)) * Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
        let best: [string, number] | null = null;
        for (const side of ["", "l", "t", "b"]) {
          lab.className = `lab${side ? ` ${side}` : ""}`;
          const r = lab.getBoundingClientRect();
          const k = (r.left < bx.left - 30 || r.right > bx.right + 4 || r.top < bx.top - 4 ? 1e6 : 0) + others.reduce((a, d) => a + ov(r, d.getBoundingClientRect()), 0);
          if (!best || k < best[1]) best = [side, k];
          if (k === 0) break;
        }
        lab.className = `lab${best![0] ? ` ${best![0]}` : ""}`;
        const mine = lab.getBoundingClientRect();
        for (const d of others) {
          const l = d.querySelector<HTMLElement>(".lab");
          if (!l || !l.offsetWidth) continue;
          const r = l.getBoundingClientRect();
          const dx = Math.max(r.left - cx, 0, cx - r.right);
          const dy = Math.max(r.top - cy, 0, cy - r.bottom);
          const pad = new DOMRect(mine.left - 4, mine.top - 4, mine.width + 8, mine.height + 8);
          if (Math.hypot(dx, dy) < 40 || ov(r, pad) > 0) d.classList.add("lab-off");
        }
      } else placeLabels();
      busy = false;
    };
    const mo = new MutationObserver((recs) => {
      if (recs.some((r) => (r.target as HTMLElement).classList?.contains("pdot") && (r.oldValue?.includes("tipon") ?? false) !== (r.target as HTMLElement).classList.contains("tipon"))) sync();
    });
    mo.observe(pb, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    return () => mo.disconnect();
  }, [placeLabels]);

  useEffect(() => {
    const t = setTimeout(placeLabels, motionOK() ? DUR.slow + 120 : 0);
    const on = () => setTimeout(placeLabels, 50);
    window.addEventListener("resize", on);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", on);
    };
  }, [mode, pin, placeLabels]);

  const dot = (p: HPoint, gone: boolean, at?: [number, number]) => {
    const [x, y] = at ?? pos(p);
    const f = formOf(p);
    const tip = tipOf(p);
    return (
      <button
        key={p.s}
        type="button"
        className={`pdot${f === "new" ? " new" : ""}${gone ? " gone" : ""}${!gone && p.s === pin ? " pin" : ""}`}
        data-s={gone ? undefined : p.s}
        style={{ left: `${x}%`, bottom: `${y}%`, ...(gone ? { opacity: 0, pointerEvents: "none" } : {}), "--ec": FORMS.find((q) => q.k === f)!.color } as React.CSSProperties}
        data-tip={gone ? undefined : tip}
        data-tip-l5={gone ? undefined : p.last5.map((q) => q.o).join(",")}
        data-tip-href={gone ? undefined : `/hero/${p.s}`}
        data-tip-go-label={gone ? undefined : `Open ${p.n}’s page →`}
        data-l={LABEL.has(p.n) || p.s === pin || undefined}
        data-top={(p.rank !== null && p.rank <= 5) || undefined}
        aria-label={tip}
        tabIndex={gone ? -1 : undefined}
      >
        {p.img ? <img src={p.img} alt="" loading="lazy" decoding="async" /> : <span className="ini">{initials(p.n)}</span>}
        <span className="lab">{p.n}</span>
      </button>
    );
  };

  return (
    <section className="card sec" id="pareto" aria-labelledby="par-h">
      <div className="sec-head">
        <div>
          <span className="kicker">Quantity or quality</span>
          <h2 id="par-h" className="disp">
            More films, or more hits?
          </h2>
          <p>
            {sf
              ? "Some heroes sign three films a year, some vanish for three years chasing one script. Further right, more films. Higher up, more of them hit. Top right is where every fan wants his hero standing."
              : "Biggest fan army, best-loved films? Not always. Further right means more followers on his official accounts, higher means audiences love his films more. The gap between the two is where fan wars begin."}
          </p>
        </div>
        <Seg options={MODES} value={mode} onChange={change} label="Chart" id="par-tab" />
      </div>
      <div className="pareto">
        <div className="legend" id="par-legend">
          <p className="lgd-note">
            <span className="lgd-wide">The ring around each face is his current form: hits among his last five films with a result.</span>
            <span className="lgd-narrow">Each dot&rsquo;s colour is his current form: hits among his last five films with a result. Tap a dot to see who it is.</span>
          </p>
          {FORMS.map((f) => (
            <span key={f.k}>
              <i className={`lgd-i${f.k === "new" ? " new" : ""}`} style={{ "--ec": f.color } as React.CSSProperties} />
              <b style={{ fontWeight: 600, color: "var(--ink-2)" }}>{f.label}</b> {f.sub}
            </span>
          ))}
        </div>
        {/* Phones only (hidden by CSS above 640px): fifty faces in 350px is a blob, so they shrink to dots and a fan picks his own hero here. */}
        <label className="pfind">
          <span>Spot your hero</span>
          <select value={pts.some((p) => p.s === pin) ? pin : ""} onChange={(e) => setPin(e.target.value)}>
            <option value="">Pick a hero…</option>
            {[...pts]
              .sort((a, b) => a.n.localeCompare(b.n))
              .map((p) => (
                <option key={p.s} value={p.s}>
                  {p.n}
                </option>
              ))}
          </select>
        </label>
        {/* data-tip-snap: a tap picks the nearest face (within 22 px), not whichever overlapping one is on top. */}
        <div className="pbox" ref={box} data-tip-snap role="group" aria-label={sf ? "Heroes by films as lead and share of hits" : "Heroes by fame and film score"}>
          {yt.map((t) => (
            <span key={`y${t}`}>
              <div className="gl" style={{ bottom: `${Y(t)}%` }} />
              <span className="yl" style={{ top: `${100 - Y(t)}%` }}>
                {t}
              </span>
            </span>
          ))}
          {xt.map((t) => (
            <span key={`x${t}`}>
              <div className="gx" style={{ left: `${X(t)}%` }} />
              <span className="xl" style={{ left: `${X(t)}%` }}>
                {t}
              </span>
            </span>
          ))}
          {/* The sweet spot: plenty of films and plenty of hits (or big fame and loved films). Under the dots, never in their way. */}
          <div className="sweet" data-testid="sweet-spot" aria-hidden style={{ left: `${X(sf ? 30 : 60)}%`, bottom: `${Y(sf ? 50 : 70)}%` }}>
            <span>Sweet spot</span>
          </div>
          <span className="better">Better ↗</span>
          <span className="ytitle">{sf ? "Hit % →" : "Film score →"}</span>
          {pts.map((p) => dot(p, false))}
          {leaving.filter((l) => !pts.some((p) => p.s === l.p.s)).map((l) => dot(l.p, true, [l.x, l.y]))}
        </div>
        <div className="paxis">
          <span />
          <span id="par-x">{sf ? "Films as lead hero →" : "Fame (official followers, 0–100) →"}</span>
          <span />
        </div>
      </div>
    </section>
  );
}
