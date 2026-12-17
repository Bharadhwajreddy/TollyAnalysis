"use client";

/* eslint-disable @next/next/no-img-element -- tiny local thumbnails inside a short animation */
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { INTRO_KEY, INTRO_MS, SCROLL_KEYS } from "@/lib/intro";

const round = (n: number) => Math.round(n * 100) / 100;

/** Where face i flies to: a golden-angle spiral, stretched to fill a wide or a tall screen. */
function flight(i: number, n: number) {
  const angle = i * 2.39996 + 0.6;
  const r = 0.56 + 0.44 * (((i * 7) % n) / n);
  const dx = Math.cos(angle) * r * 45;
  let dy = Math.sin(angle) * r * 40;
  // Keep the band just under the board clear: the site's name is written there.
  if (dy > 8 && dy < 30) dy = 31 + (dy - 8) * 0.4;
  return { dx: round(dx), dy: round(dy) };
}

/**
 * The opening, on a fresh landing on the home page (once per browser session, never for reduced motion):
 * a clapperboard claps, the heroes' faces burst out of it, and the overlay fades to the page. About 2 seconds;
 * any click, tap, key, scroll or resize skips it. The CSS plays all of it (globals.css, "Opening"), so it works
 * without scripts too. The script only marks the session and hands the page back on a skip or at the end.
 */
export function Intro({ faces }: { faces: string[] }) {
  const path = usePathname();
  // Only the page the visitor landed on: arriving at the home page later, by a link, never replays it.
  const [eligible] = useState(() => path === "/" && faces.length > 0);
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!eligible) return;
    const html = document.documentElement;
    const el = root.current;
    if (html.dataset.intro !== "play" || !el) {
      // Repeat visit in this session, reduced motion or a deep link: the CSS already hid it before first paint.
      setGone(true);
      return;
    }
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* private mode: it may play again next time */
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    let done = false;
    const width = window.innerWidth;
    const EVENTS = ["keydown", "pointerdown", "wheel", "touchmove", "resize"] as const;
    const onEvent = (e: Event) => {
      if (e.type === "resize" && window.innerWidth === width) return; // a phone's address bar settling is not a skip
      // A press on the skip button or anywhere on the overlay is fully used up by the skip.
      if (e.type === "pointerdown" && el.contains(e.target as Node)) e.preventDefault();
      // Space, Page Down, arrows, Home and End skip it without also scrolling the page.
      if (e.type === "keydown" && SCROLL_KEYS.includes((e as KeyboardEvent).key)) e.preventDefault();
      finish();
    };
    const teardown = () => {
      done = true;
      timers.forEach(clearTimeout);
      EVENTS.forEach((t) => window.removeEventListener(t, onEvent, true));
    };
    const finish = () => {
      if (done) return;
      teardown();
      html.dataset.intro = "done";
      setGone(true);
      window.dispatchEvent(new Event("ta:intro-end"));
    };
    skip.current = finish;
    EVENTS.forEach((t) => window.addEventListener(t, onEvent, { capture: true, passive: t !== "pointerdown" && t !== "keydown" }));
    // Where the overlay's own clock is (its CSS started at first paint, before this script woke up).
    const a0 = el.querySelector(".intro-board")?.getAnimations()[0];
    const elapsed = typeof a0?.currentTime === "number" ? a0.currentTime : 0;
    timers.push(setTimeout(finish, Math.max(0, INTRO_MS + 100 - elapsed)));
    return teardown;
  }, [eligible]);

  if (!eligible || gone) return null;
  const n = faces.length;
  return (
    <div className="intro" ref={root} data-testid="intro" onClick={() => skip.current()}>
      <div className="intro-bg" aria-hidden>
        <div className="intro-stage">
          <span className="intro-flash" />
          {Array.from({ length: 16 }, (_, i) => {
            const f = flight(i * 3 + 1, 48);
            return <span key={`s${i}`} className="intro-spark" style={{ "--dx": `${f.dx * 1.25}vw`, "--dy": `${f.dy * 1.25}vh`, "--i": i } as CSSProperties} />;
          })}
          {faces.map((src, i) => {
            const f = flight(i, n);
            return (
              <span key={src} className="intro-ball" style={{ "--dx": `${f.dx}vw`, "--dy": `${f.dy}vh`, "--i": i, "--sz": `${7.2 + (i % 4) * 1.5}vmin` } as CSSProperties}>
                <img src={src} alt="" width={88} height={88} decoding="async" loading="lazy" />
              </span>
            );
          })}
          <div className="intro-board">
            <div className="intro-arm" />
            <div className="intro-arm-base" />
            <div className="intro-slate">
              <span>
                <i>Prod.</i> Tollywood Analysis
              </span>
              <span>
                <i>Scene</i> Who is No.&nbsp;1?
              </span>
              <span className="intro-slate-row">
                <span>
                  <i>Take</i> 1
                </span>
                <span>
                  <i>Cast</i> Every hero
                </span>
              </span>
            </div>
          </div>
        </div>
        <p className="intro-title">
          <span className="intro-title-name">
            TA<i>.</i> Tollywood Analysis
          </span>
          <span className="intro-title-tag">Lights. Camera. Numbers.</span>
        </p>
      </div>
      <button type="button" className="intro-skip" onClick={() => skip.current()}>
        Skip intro
      </button>
    </div>
  );
}
