import type { ReactNode } from "react";

/** The dark title band at the top of a page, in the home banner's style (smaller, no podium). */
export function PageBand({ kicker, title, children, aside }: { kicker: string; title: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="pband">
      <div className="pb-text">
        <span className="kicker">{kicker}</span>
        <h1 className="disp">{title}</h1>
        {children}
      </div>
      {aside && <div className="pb-aside">{aside}</div>}
    </header>
  );
}
