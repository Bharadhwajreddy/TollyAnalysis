"use client";

import Link from "next/link";

/** Year and type changes stay on the same page: no whole-page transition (see the `default` map in app/layout.tsx). */
const SAME = ["same-page"];
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { motionOK } from "@/components/home2/util";

const Arrow = ({ left = false }: { left?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {left ? <path d="M12.5 4.5 7 10l5.5 5.5" /> : <path d="M7.5 4.5 13 10l-5.5 5.5" />}
  </svg>
);

/** Year picker: previous / next and a menu of every year with its count. The page itself is the server's. */
export function YearPicker({ year, years, hrefs }: { year: number; years: { y: number; n: number; partial: boolean }[]; hrefs: Record<number, string> }) {
  const router = useRouter();
  const i = years.findIndex((x) => x.y === year);
  const prev = years[i + 1];
  const next = years[i - 1];
  return (
    <nav className="ypick" aria-label="Year">
      {prev ? (
        <Link href={hrefs[prev.y]} scroll={false} transitionTypes={SAME} aria-label={`Previous year, ${prev.y}`} className="yarr">
          <Arrow left />
        </Link>
      ) : (
        <span className="yarr off" aria-hidden>
          <Arrow left />
        </span>
      )}
      <div className="ysel">
        <h2 id="list-h" className="disp">
          {year}
        </h2>
        <span className="ycaret" aria-hidden>
          ▾
        </span>
        <select aria-label="Pick a year" value={year} onChange={(e) => router.push(hrefs[Number(e.target.value)], { scroll: false, transitionTypes: SAME })}>
          {years.map((x) => (
            <option key={x.y} value={x.y}>
              {x.y} · {x.n} {x.partial ? "so far" : "films"}
            </option>
          ))}
        </select>
      </div>
      {next ? (
        <Link href={hrefs[next.y]} scroll={false} transitionTypes={SAME} aria-label={`Next year, ${next.y}`} className="yarr nx">
          <Arrow />
        </Link>
      ) : (
        <span className="yarr off" aria-hidden>
          <Arrow />
        </span>
      )}
    </nav>
  );
}

/** The type filter as links (shareable URLs) with the home's sliding pill. */
export function TypeLinks({ value, options }: { value: string; options: { k: string; label: string; short: string; n: number; href: string }[] }) {
  const box = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  const place = useCallback(
    (go: boolean) => {
      const b = box.current?.querySelector<HTMLElement>(`a[data-k="${value}"]`);
      const p = pill.current;
      if (!b || !p || !b.offsetWidth) return;
      p.classList.toggle("go", go && motionOK());
      p.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      p.style.width = `${b.offsetWidth}px`;
      p.style.height = `${b.offsetHeight}px`;
    },
    [value],
  );
  useLayoutEffect(() => {
    place(placed.current);
    placed.current = true;
  }, [place]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [place]);
  return (
    <nav ref={box} className="seg tlinks" aria-label="Type of release">
      <span ref={pill} className="pill" aria-hidden />
      {options.map((o) =>
        o.n === 0 && o.k !== value ? (
          // Nothing of this type this year: shown, so the row keeps its shape, but not a link.
          <span key={o.k} data-k={o.k} className="tl-off" aria-disabled="true" title={`No ${o.label.toLowerCase()} releases this year`}>
            <span className="tl-l">{o.label}</span>
            <span className="tl-s">{o.short}</span>
            <em>0</em>
          </span>
        ) : (
          <Link key={o.k} data-k={o.k} href={o.href} scroll={false} transitionTypes={SAME} aria-current={o.k === value ? "page" : undefined}>
            <span className="tl-l">{o.label}</span>
            <span className="tl-s">{o.short}</span>
            <em>{o.n}</em>
          </Link>
        ),
      )}
    </nav>
  );
}
