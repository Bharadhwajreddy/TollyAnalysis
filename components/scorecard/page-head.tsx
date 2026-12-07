import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The top band of an inner page, in the home banner's look: kicker, a Stadium headline, one or two sentences,
 * and optionally a face on the left and a few big numbers on the right. `lite` is the quieter card version
 * for reading pages (method, annexure, legal).
 */
export function PageHead({
  kicker,
  title,
  sub,
  crumb,
  face,
  aside,
  lite = false,
  children,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  crumb?: { href: string; label: string };
  face?: ReactNode;
  aside?: ReactNode;
  lite?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className={`phead${lite ? " lite card" : ""}`}>
      <div className="ph-main">
        {crumb ? (
          <Link className="crumb" href={crumb.href}>
            ← {crumb.label}
          </Link>
        ) : null}
        <div className="ph-id">
          {face}
          <div className="ph-text">
            {kicker ? <span className="kicker">{kicker}</span> : null}
            <h1 className="disp">{title}</h1>
          </div>
        </div>
        {sub ? <p className="ph-sub">{sub}</p> : null}
        {children}
      </div>
      {aside ? <div className="ph-aside">{aside}</div> : null}
    </header>
  );
}

/** One big number in the page band. */
export function PhStat({ v, l, accent = false }: { v: ReactNode; l: ReactNode; accent?: boolean }) {
  return (
    <div className={`ph-stat${accent ? " acc" : ""}`}>
      <strong>{v}</strong>
      <span>{l}</span>
    </div>
  );
}

/** A section card with the home's head: kicker, Stadium h2, a line of copy, and something on the right. */
export function Sec({ id, kicker, title, intro, aside, children, className = "" }: { id: string; kicker?: ReactNode; title: ReactNode; intro?: ReactNode; aside?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section className={`card sec ${className}`} id={id} aria-labelledby={`${id}-h`}>
      <div className="sec-head">
        <div>
          {kicker ? <span className="kicker">{kicker}</span> : null}
          <h2 id={`${id}-h`} className="disp">
            {title}
          </h2>
          {intro ? <p>{intro}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
