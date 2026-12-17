"use client";

/* eslint-disable @next/next/no-img-element -- small local portraits */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { KbdK } from "@/components/search/kbd-k";
import { prefetchSearch, usePalette } from "@/components/search/command-palette";
import { COUNT_MAX, DUR, EASE, motionOK, tweenText } from "@/components/home2/util";

/** The podium counts up once per visit: coming back to the page (back button) shows it as it ended. */
let played = false;
import type { HHero } from "@/lib/home/types";

const SearchIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <circle cx="9" cy="9" r="6" />
    <path d="m14 14 4 4" strokeLinecap="round" />
  </svg>
);

/** Count-up delays by place (ms): No. 1 first, then 2 and 3, then 4 and 5. */
const DELAY = [0, DUR.fast / 2, DUR.fast, DUR.fast * 1.6, DUR.fast * 2];

/** The opening card: the question, how we answer it, search, and the top five on a podium that counts up once. */
export function Banner({ top, heroes, films }: { top: HHero[]; heroes: number; films: number }) {
  const { open } = usePalette();
  const pod = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = pod.current;
    if (!el || played || !motionOK() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (ents) => {
        if (!ents.some((x) => x.isIntersecting)) return;
        io.disconnect();
        played = true;
        // The one show-piece: the steps rise (slow token) and the scores count up (capped at COUNT_MAX), 1 first.
        el.querySelectorAll<HTMLElement>(".pod").forEach((p, i) => {
          const st = p.querySelector<HTMLElement>("strong")!;
          const d = DELAY[i];
          const to = st.textContent ?? "";
          st.textContent = (parseFloat(to) - 25).toFixed(1);
          setTimeout(() => tweenText(st, to, st.textContent, COUNT_MAX), d);
          p.querySelector(".blk")?.animate([{ transform: "scaleY(.2)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: DUR.slow, delay: d, easing: EASE, fill: "backwards" });
        });
      },
      { threshold: 0.4 },
    );
    // While the clapperboard plays, the podium waits under it and rises once the overlay is gone.
    const start = () => io.observe(el);
    if (document.documentElement.dataset.intro === "play") window.addEventListener("ta:intro-end", start, { once: true });
    else start();
    return () => {
      window.removeEventListener("ta:intro-end", start);
      io.disconnect();
    };
  }, []);
  const five = top.slice(0, 5);
  const tied = (h: HHero) => top.filter((x) => x.rank === h.rank).length > 1;
  return (
    <section className="banner" aria-labelledby="ix-h">
      <div className="b-text">
        <span className="kicker">Telugu cinema · since 2000</span>
        <h1 id="ix-h" className="disp">
          Who is Tollywood&rsquo;s <em>biggest hero?</em>
        </h1>
        <p>
          Every fan club has an answer, usually shouted from under a cut-out. Ours comes from {films.toLocaleString("en-IN")} films since 2000: how audiences took them, what they collected, how many fans follow the hero and how his last few Fridays went. {heroes} heroes,
          one number each.
        </p>
        <button className="bsearch" type="button" onClick={() => open()} onMouseEnter={prefetchSearch} onFocus={prefetchSearch}>
          <SearchIcon />
          <span className="t-l">Type your hero, a film or a director…</span>
          <span className="t-s">Find a hero, director or film</span>
          <KbdK />
        </button>
      </div>
      {/* In rank order for screen readers and the keyboard (an ordered list); laid out 4 2 1 3 5 on screen (CSS order). */}
      <ol className="podium" ref={pod} aria-label="Top five heroes">
        {five.map((h, i) => (
          <li key={h.s} className={`pod p${i + 1}`}>
            <Link href={`/hero/${h.s}`} aria-label={`${tied(h) ? "Joint " : ""}No. ${h.rank}: ${h.n}, Tolly Index ${h.idx.toFixed(1)}`}>
              <img src={h.img ?? ""} alt="" width={112} height={112} />
              <b>{h.n}</b>
              <strong>{h.idx.toFixed(1)}</strong>
              <span className="blk">{tied(h) ? `=${h.rank}` : h.rank}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
