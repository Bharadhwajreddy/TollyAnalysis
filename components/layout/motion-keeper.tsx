"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { motionOK } from "@/components/home2/util";

/**
 * Page-to-page motion state (app/motion.css reads it from <html>).
 *
 * data-vt="top"   a navigation is starting from the top of a page: the old page can fade out in place and the wine
 *                 head band can reshape into the next page's band (its picture is what the reader sees).
 * data-vt="deep"  it starts from further down: the old page goes at once and the new one rises (the old picture would
 *                 be the page's top, not what was on screen).
 * data-pending    a navigation is under way: a thin bar grows under the header once it takes longer than 150ms.
 *
 * It also moves the header's underline to the tab you clicked straight away, so the click answers before the next
 * page is ready. Everything here is cleared once the new page has been committed and its transition has played.
 */
/** How far down a page can be for the band to carry over: further down, its move to the top would read as a jump. */
const TOP = 48;
const NAV_OF: [RegExp, string][] = [
  [/^\/(heroes|hero\/)/, "/heroes"],
  [/^\/(directors|director\/)/, "/directors"],
  [/^\/compare(\/|$)/, "/compare"],
  [/^\/friday(\/|$)/, "/friday"],
];

let startedAt = 0;
/** The path of the page on screen (committed), to tell a page change from a same-page history step. */
let shown = "";
let clearVt: ReturnType<typeof setTimeout> | undefined;
let clearPending: ReturnType<typeof setTimeout> | undefined;

/** Marks a navigation as starting now (link clicks and back/forward do this on their own; call it before router.push). */
export function markNavigation(to?: string) {
  const root = document.documentElement;
  if (to !== undefined) {
    try {
      const u = new URL(to, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      slideUnderline(u.pathname);
    } catch {
      return;
    }
  }
  clearTimeout(clearVt);
  clearTimeout(clearPending);
  root.dataset.vt = window.scrollY < TOP ? "top" : "deep";
  // The old page's picture is pinned to the new page's top. This puts it back where it was on screen.
  root.style.setProperty("--vt-y", `${Math.round(window.scrollY)}px`);
  root.dataset.pending = "";
  startedAt = performance.now();
  // If nothing arrives (a cancelled click, an offline tap), let go after a while.
  clearPending = setTimeout(reset, 10000);
}

function reset() {
  const root = document.documentElement;
  delete root.dataset.vt;
  delete root.dataset.pending;
  document.querySelectorAll("header.site .nav a[data-going]").forEach((a) => a.removeAttribute("data-going"));
  // The header puts its underline back under the current tab on resize.
  window.dispatchEvent(new Event("resize"));
}

/** The accent underline under the main nav sets off for the tab that will be current. */
function slideUnderline(path: string) {
  const href = NAV_OF.find(([re]) => re.test(path))?.[1];
  const nav = document.querySelector<HTMLElement>("header.site .nav");
  const ul = nav?.querySelector<HTMLElement>(".ul");
  if (!nav || !ul) return;
  nav.querySelectorAll("a[data-going]").forEach((a) => a.removeAttribute("data-going"));
  const a = href ? nav.querySelector<HTMLElement>(`a[data-href="${href}"]`) : null;
  if (!a) return;
  // The tab takes its current weight now (and the old one lets go of it), so it is measured at its final width.
  a.setAttribute("data-going", "");
  placeUnderline(ul, a);
  // The hover highlight under the pointer follows the tab's new width in the same move.
  const hl = nav.querySelector<HTMLElement>(".hl");
  if (hl && hl.style.opacity === "1" && a.matches(":hover")) {
    hl.style.left = `${a.offsetLeft}px`;
    hl.style.width = `${a.offsetWidth}px`;
  }
}

/**
 * Puts the nav underline under a tab. It moves by transform only (a 100px bar, shifted and scaled), so the move runs
 * on the compositor in one piece even while the next page is being built.
 */
export function placeUnderline(ul: HTMLElement, a: HTMLElement) {
  ul.style.opacity = "1";
  ul.style.transform = `translateX(${a.offsetLeft + 12}px) scaleX(${Math.max(0, a.offsetWidth - 24) / 100})`;
}

export function MotionKeeper() {
  const path = usePathname();
  const first = useRef(true);

  // In the commit that shows the new page (before its picture is taken): the pending bar finishes, and the band
  // naming is let go once the transition has had time to play.
  useLayoutEffect(() => {
    shown = path;
    if (first.current) {
      first.current = false;
      return;
    }
    const root = document.documentElement;
    clearTimeout(clearPending);
    document.querySelectorAll("header.site .nav a[data-going]").forEach((a) => a.removeAttribute("data-going"));
    if ("pending" in root.dataset) {
      if (performance.now() - startedAt > 150) {
        root.dataset.pending = "done";
        clearPending = setTimeout(() => delete root.dataset.pending, 320);
      } else delete root.dataset.pending;
    }
    clearTimeout(clearVt);
    clearVt = setTimeout(() => delete root.dataset.vt, 900);
  }, [path]);

  useEffect(() => {
    // Capture phase: runs before the link's own click handler starts the navigation.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      markNavigation();
      slideUnderline(u.pathname);
    };
    // Back and forward: only a step to another page (filters and sorts keep their own history on the same page).
    // Portraits that load as you scroll fade in over 200ms instead of popping into place (only lazy ones: anything
    // in the first screen is already there when the page is drawn).
    const onLoad = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.loading !== "lazy" || !img.closest("main") || !motionOK()) return;
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    };
    document.addEventListener("load", onLoad, true);
    const onPop = () => {
      if (location.pathname === shown) return;
      markNavigation();
      slideUnderline(location.pathname);
    };
    document.addEventListener("click", onClick, true);
    // Says the page's clicks are now answered (tests wait for it).
    document.documentElement.dataset.motion = "on";
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("load", onLoad, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}
