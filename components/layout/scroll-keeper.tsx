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
 */
const KEY = "ta-scroll";
const mem = new Map<string, number>();
function load() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    for (const [k, v] of Object.entries(s)) if (!mem.has(k)) mem.set(k, v);
  } catch {}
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

  useLayoutEffect(() => {
    cur.current = path;
    // Only for a back/forward that just happened (a same-path history step never gets here).
    if (!traversing.current || performance.now() - traversing.current > 3000) return;
    traversing.current = 0;
    const y = mem.get(path);
    if (y !== undefined) window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }, [path]);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    load();
    // A reload or a back/forward arrival from another site: put the page back where it was too.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const y = mem.get(cur.current);
    if (y !== undefined && (nav?.type === "reload" || nav?.type === "back_forward")) window.scrollTo({ top: y, left: 0, behavior: "instant" });

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        mem.set(cur.current, Math.round(window.scrollY));
      });
    };
    const onPop = () => {
      // Remember where we are leaving from (the scroll event for it may not have fired yet).
      mem.set(cur.current, Math.round(window.scrollY));
      traversing.current = performance.now();
    };
    const onHide = () => {
      mem.set(cur.current, Math.round(window.scrollY));
      persist();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return null;
}
