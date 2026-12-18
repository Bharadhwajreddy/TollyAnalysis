"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { COUNT_MAX } from "@/components/home2/util";

/**
 * Counts a figure like "1,148", "36.4M" or "90.0" up (the last 30% of the way, in at most COUNT_MAX = 600ms, the
 * site's motion cap) the first time it is on screen. Server-rendered with the final value, so it reads correctly
 * without JavaScript and for screen readers; skipped when the visitor asks for reduced motion.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const m = /^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/.exec(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  // A layout effect: a figure already on screen starts before the first paint (no flash of the final value first).
  useLayoutEffect(() => {
    if (!m || !ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ""));
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const grouped = num.includes(",");
    const fmt = (v: number) => pre + (grouped ? Math.round(v).toLocaleString("en-IN") : v.toFixed(decimals)) + post;
    let raf = 0;
    const start = () => {
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / COUNT_MAX);
        setShown(fmt(target * (0.7 + 0.3 * (1 - (1 - p) ** 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      setShown(fmt(target * 0.7));
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        start();
      },
      { threshold: 0.4 },
    );
    const r = ref.current.getBoundingClientRect();
    // On screen now, or in the first screen of a page that is about to be scrolled to its top (a navigation commit).
    if ((r.bottom > 0 && r.top < innerHeight) || r.top + scrollY < innerHeight * 0.8) start();
    else io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
