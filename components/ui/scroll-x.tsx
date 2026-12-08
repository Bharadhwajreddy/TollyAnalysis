"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A table box that scrolls sideways on narrow screens and says so: the edge with more beyond it fades out, and
 * "Swipe for more →" sits under it until the reader reaches the end (styles in app/pages2.css, `.sx`).
 */
export function ScrollX({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    const w = wrap.current;
    if (!el || !w) return;
    const on = () => {
      const more = el.scrollWidth > el.clientWidth + 1;
      w.toggleAttribute("data-fl", more && el.scrollLeft > 1);
      w.toggleAttribute("data-fr", more && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    on();
    el.addEventListener("scroll", on, { passive: true });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", on);
      ro.disconnect();
    };
  }, []);
  return (
    <div ref={wrap} className={`card sx ${className}`}>
      {/* A scrolling region gets keyboard focus so it can be scrolled without a mouse. */}
      <div ref={box} className="tblwrap wide sx-box" tabIndex={0} role="region" aria-label={label}>
        {children}
      </div>
      <p className="sx-hint" aria-hidden>
        Swipe for more →
      </p>
    </div>
  );
}
