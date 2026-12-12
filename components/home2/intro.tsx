"use client";

/* eslint-disable @next/next/no-img-element -- tiny local thumbnails inside a short animation */
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BEAT, INTRO_KEY, LATEST_TAKEOVER, SCROLL_KEYS, cameraPath, poseTransform, type Box } from "@/lib/intro";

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

/** A podium place's face, name and score, in page coordinates (the box the camera frames). */
function boxOf(n: number, ox: number, oy: number): Box | null {
  const pod = document.querySelector<HTMLElement>(`.podium [data-cam="${n}"]`);
  if (!pod) return null;
  const parts = [...pod.querySelectorAll<HTMLElement>("img, b, strong")].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
  if (!parts.length) return null;
  const l = Math.min(...parts.map((r) => r.left));
  const t = Math.min(...parts.map((r) => r.top));
  const rr = Math.max(...parts.map((r) => r.right));
  const b = Math.max(...parts.map((r) => r.bottom));
  return { x: l - ox, y: t - oy, w: rr - l, h: b - t };
}

/**
 * The opening, on a fresh landing on the home page (once per browser session, never for reduced motion):
 * a clapperboard claps and the heroes' faces burst out of it; then a handheld camera whips onto No. 1 on the podium,
 * jerks across to No. 2 and No. 3 (overshoot, a hard jolt and roll on each stop, a nudge onto the mark, a streaky whip
 * in between) and pulls
 * out to the whole page. About 5 seconds; any click, tap, key, scroll or resize skips it.
 *
 * The camera is one Web Animation (transform only, composited) on #stage, the wrapper around the header, page
 * and footer, so nothing is laid out again: when it ends or is skipped the wrapper simply has no transform.
 * If scripts never run, the CSS alone plays the clap and clears the overlay (globals.css, "Opening").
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
    if ((html.dataset.intro !== "play" && html.dataset.intro !== "cam") || !el) {
      // Repeat visit in this session, reduced motion or a deep link: the CSS already hid it before first paint.
      setGone(true);
      return;
    }
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* private mode: it may play again next time */
    }
    const stage = document.getElementById("stage");
    const anims: Animation[] = [];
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
    /** Stops everything and gives the page back exactly as it is laid out (the wrapper has no transform left). */
    const teardown = () => {
      done = true;
      anims.forEach((a) => a.cancel());
      timers.forEach(clearTimeout);
      EVENTS.forEach((t) => window.removeEventListener(t, onEvent, true));
      if (stage) {
        stage.style.transformOrigin = "";
        stage.style.willChange = "";
      }
      document.querySelectorAll(".podium .cam-on").forEach((p) => p.classList.remove("cam-on"));
      html.style.scrollbarGutter = "";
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
    if (!stage || elapsed > LATEST_TAKEOVER || window.scrollY > 2 || typeof stage.animate !== "function") {
      // Too late (or nothing to film): the CSS ends the opening on its own; tidy up once it has.
      timers.push(setTimeout(finish, Math.max(0, 2400 - elapsed)));
      return teardown;
    }
    // The camera hides the page's scrollbar (globals.css); where it took up room, its gutter is kept so nothing
    // reflows. Only then: with overlay or hidden scrollbars a "stable" gutter would add 15px and move the page.
    if (window.innerWidth - html.clientWidth > 0) html.style.scrollbarGutter = "stable";
    html.dataset.intro = "cam";

    // The three faces the camera visits, in their full-size photos (sharper close up); swapped in only once loaded.
    const pods = [1, 2, 3].map((n) => document.querySelector<HTMLImageElement>(`.podium [data-cam="${n}"] img`));
    const sharp = pods.map((img) => {
      const full = img?.currentSrc.replace("/heroes/thumb/", "/heroes/");
      if (!img || !full || full === img.currentSrc) return null;
      const pre = new Image();
      pre.src = full;
      return pre.decode().then(
        () => full,
        () => null,
      );
    });

    const run = async () => {
      if (done) return;
      const full = await Promise.race([Promise.all(sharp), new Promise<null[]>((r) => setTimeout(() => r([null, null, null]), 60))]);
      full.forEach((src, i) => {
        if (src && pods[i]) pods[i].src = src;
      });
      const vw = html.clientWidth;
      const vh = window.innerHeight;
      const o = stage.getBoundingClientRect();
      const boxes = [1, 2, 3].map((n) => boxOf(n, o.left, o.top));
      if (boxes.some((b) => !b)) return finish();
      // The banner: every stop stays inside it (no cream page, gutter or next card in a close-up).
      const ban = document.querySelector(".banner")?.getBoundingClientRect();
      const bounds = ban && ban.width > 0 ? { x: ban.left - o.left, y: ban.top - o.top, w: ban.width, h: ban.height } : undefined;
      const frames = cameraPath(boxes as [Box, Box, Box], { x: vw / 2 - o.left, y: vh / 2 - o.top, s: 1 }, vw, vh, undefined, bounds);
      const total = BEAT.end - BEAT.whip;
      stage.style.transformOrigin = "0 0";
      stage.style.willChange = "transform";
      // Transform only: the live page is never filtered (a full-page blur costs frames on a mid-range phone).
      const cam = stage.animate(
        frames.map((f) => ({ offset: Math.min(f.t / total, 1), transform: poseTransform(f, vw, vh, o.left, o.top) })),
        { duration: total, easing: "linear" },
      );
      cam.onfinish = () => finish();
      anims.push(cam);
      // The clapperboard's world is swung out of frame the way the camera turns (the page arrives moving right).
      const bg = el.querySelector<HTMLElement>(".intro-bg");
      if (bg) {
        const out = bg.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(42%) scale(1.04)", opacity: 0 }], { duration: 300, easing: "cubic-bezier(.55,0,.85,.45)", fill: "forwards" });
        // Gone for good: its faces and sparks stop costing frames while the camera works.
        out.onfinish = () => (bg.style.visibility = "hidden");
        anims.push(out);
      }
      // The whip-pan: a streak layer over the page (opacity and transform only, on the GPU), strongest at full speed.
      const smear = el.querySelector<HTMLElement>(".intro-smear");
      if (smear)
        anims.push(
          smear.animate(
            frames.map((f) => ({ offset: Math.min(f.t / total, 1), opacity: round(Math.min(f.blur / 6, 1) * 0.9), transform: `translateX(${round(f.dir * f.blur * 6)}px) scaleX(${round(1 + f.blur * 0.05)})` })),
            { duration: total, easing: "linear", fill: "forwards" },
          ),
        );
      // Letterbox bars while the camera is "rolling": in on the whip, held through No. 3, out with the pull-out.
      // The effect runs linear; each keyframe carries its own curve, so the hold lands on the beat clock.
      const ease = "cubic-bezier(.22,1,.36,1)";
      el.querySelectorAll<HTMLElement>(".intro-bar").forEach((b) =>
        anims.push(
          b.animate(
            [
              { transform: "scaleY(0)", offset: 0, easing: ease },
              { transform: "scaleY(1)", offset: 280 / total, easing: "linear" },
              { transform: "scaleY(1)", offset: (BEAT.out - BEAT.whip + 260) / total, easing: ease },
              { transform: "scaleY(0)", offset: (BEAT.out - BEAT.whip + 640) / total },
            ],
            { duration: total, easing: "linear", fill: "forwards" },
          ),
        ),
      );
      // A flash of light on each face as the camera lands on it.
      const at = [BEAT.whip + 200, BEAT.two + 190, BEAT.three + 190];
      at.forEach((t, i) =>
        timers.push(
          setTimeout(() => {
            document.querySelectorAll(".podium .cam-on").forEach((p) => p.classList.remove("cam-on"));
            document.querySelector(`.podium [data-cam="${i + 1}"]`)?.classList.add("cam-on");
          }, t - BEAT.whip),
        ),
      );
      timers.push(setTimeout(() => document.querySelectorAll(".podium .cam-on").forEach((p) => p.classList.remove("cam-on")), BEAT.out - BEAT.whip));
    };
    timers.push(setTimeout(run, Math.max(0, BEAT.whip - elapsed)));
    // Belt and braces: whatever happens, the page is handed back by the end.
    timers.push(setTimeout(finish, BEAT.end - elapsed + 400));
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
      <span className="intro-smear" aria-hidden />
      <span className="intro-bar t" aria-hidden />
      <span className="intro-bar b" aria-hidden />
      <button type="button" className="intro-skip" onClick={() => skip.current()}>
        Skip intro
      </button>
    </div>
  );
}
