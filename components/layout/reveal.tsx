"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { DUR, EASE } from "@/components/home2/util";

/**
 * Cards rise into place as they scroll into view. Content is fully visible at rest: cards already on screen
 * never animate, and nothing is hidden before the animation runs (it starts from a visible 0.6 opacity).
 */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (ents) =>
        ents.forEach((en) => {
          const el = en.target;
          if (!seen.has(el)) {
            seen.add(el);
            if (en.isIntersecting) io.unobserve(el);
            return;
          }
          if (en.isIntersecting) {
            io.unobserve(el);
            el.animate([{ opacity: 0.6, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: DUR.slow, easing: EASE });
          }
        }),
      { rootMargin: "0px 0px -6% 0px" },
    );
    document.querySelectorAll(".home .card, .home .banner, .pg .card, .deeper > h2, .site-foot .wrap > div").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);
  return null;
}
