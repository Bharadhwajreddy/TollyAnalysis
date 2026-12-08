"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Back and forward return to the exact place you left, without showing the top of the page first.
 *
 * The browser's own restoration runs before the page it returns to is drawn (navigations are React transitions
 * here, with a view transition), so it lands short or on the top and then jumps. Instead: restoration is manual,
 * every page's scroll position is kept per path for this tab, and on a back/forward navigation it is put back in a
 * layout effect of the commit that shows the page, before the view transition takes its "new" picture.
 * Ordinary link navigations are left to Next.js (top of the new page, instantly: see data-scroll-behavior).
 *
 * Raw scrollY is not enough: what sits above the place you left can be a different height when you come back (an
 * open leaderboard row is closed again, a count-up is still settling). So each position also keeps an anchor, the
 * element (a section or a leaderboard row) nearest the top of the screen and how far it was from the top, and the
 * restore lines that element up again, re-checking for a moment while the page settles.
 */
const KEY = "ta-scroll";
type Pos = { y: number; a?: string; o?: number };
const mem = new Map<string, Pos>();
function load() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, Pos | number>;
    for (const [k, v] of Object.entries(s)) if (!mem.has(k)) mem.set(k, typeof v === "number" ? { y: v } : v);
  } catch {}
}

const ANCHORS = "main tr[data-s], main section[id], main [id]:not(svg *)";
const sel = (el: Element) => (el.matches("tr[data-s]") ? `tr[data-s="${(el as HTMLElement).dataset.s}"]` : `#${CSS.escape(el.id)}`);
/** Where we are: scrollY plus the anchor element nearest the top of the screen (rows win over sections). */
function here(): Pos {
  const y = Math.round(window.scrollY);
  if (y < 1) return { y };
  let best: { el: Element; top: number; size: number } | null = null;
  for (const el of document.querySelectorAll(ANCHORS)) {
    if (!el.id && !el.matches("tr[data-s]")) continue;
    const r = el.getBoundingClientRect();
    if (!r.height || r.bottom <= 0 || r.top > window.innerHeight / 2) continue;
    const size = r.height;
    if (!best || Math.abs(r.top) + size / 50 < Math.abs(best.top) + best.size / 50) best = { el, top: r.top, size };
  }
  return best ? { y, a: sel(best.el), o: Math.round(best.top) } : { y };
}
/** Scrolls to a kept position, then keeps its anchor in place for a moment while the page settles. */
function restore(p: Pos) {
  window.scrollTo({ top: p.y, left: 0, behavior: "instant" });
  if (!p.a) return;
  const fix = () => {
    const el = document.querySelector(p.a!);
    if (!el) return;
    const d = Math.round(el.getBoundingClientRect().top - (p.o ?? 0));
    if (Math.abs(d) >= 1) window.scrollTo({ top: window.scrollY + d, left: 0, behavior: "instant" });
  };
  fix();
  // Re-check over the next frames unless the reader scrolls first.
  let stop = false;
  const quit = () => (stop = true);
  window.addEventListener("wheel", quit, { once: true, passive: true });
  window.addEventListener("touchstart", quit, { once: true, passive: true });
  window.addEventListener("keydown", quit, { once: true });
  const t0 = performance.now();
  const tick = () => {
    if (stop) return;
    fix();
    if (performance.now() - t0 < 700) requestAnimationFrame(tick);
    else {
      window.removeEventListener("wheel", quit);
      window.removeEventListener("touchstart", quit);
      window.removeEventListener("keydown", quit);
    }
  };
  requestAnimationFrame(tick);
}
function persist() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(mem)));
  } catch {}
}

export function ScrollKeeper() {
  const path = usePathname();
  const cur = useRef(path);
  const traversing = useRef(0);
  // Set when we start leaving a page: from then on its kept position is final (the old page can still shift or be
  // scrolled while the next one loads, and that must not overwrite where the reader actually was).
  const frozen = useRef<string | null>(null);

  useLayoutEffect(() => {
    cur.current = path;
    frozen.current = null;
    // Only for a back/forward that just happened (a same-path history step never gets here).
    if (!traversing.current || performance.now() - traversing.current > 3000) return;
    traversing.current = 0;
    const p = mem.get(path);
    if (p !== undefined) restore(p);
  }, [path]);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    load();
    // A reload or a back/forward arrival from another site: put the page back where it was too.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const p = mem.get(cur.current);
    if (p !== undefined && (nav?.type === "reload" || nav?.type === "back_forward")) restore(p);

    let raf = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (frozen.current === cur.current) return;
        mem.set(cur.current, { y: Math.round(window.scrollY) });
        // The anchor is looked up once scrolling pauses (and again on the click that leaves the page).
        clearTimeout(idle);
        idle = setTimeout(() => frozen.current !== cur.current && mem.set(cur.current, here()), 150);
      });
    };
    let thaw: ReturnType<typeof setTimeout> | undefined;
    const freeze = () => {
      mem.set(cur.current, here());
      frozen.current = cur.current;
      clearTimeout(thaw);
      // If the navigation never happens, start keeping track again.
      thaw = setTimeout(() => (frozen.current = null), 4000);
    };
    // Bubble phase on window: runs after the app's own handlers, so a link whose click was cancelled is ignored.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self")) return;
      const u = new URL(a.href, location.href);
      if (u.origin === location.origin && u.pathname !== location.pathname) freeze();
    };
    const onPop = () => {
      // Remember where we are leaving from (the scroll event for it may not have fired yet).
      freeze();
      traversing.current = performance.now();
    };
    const onHide = () => {
      mem.set(cur.current, here());
      persist();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      clearTimeout(thaw);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return null;
}
