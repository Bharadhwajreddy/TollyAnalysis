import type { ReactNode } from "react";

/**
 * The dark title band at the top of a page, in the home banner's style. With a `podium` (the top three), the
 * podium stands on the band's bottom edge on the right and the `aside` numbers move under the text.
 */
export function PageBand({ kicker, title, children, aside, podium }: { kicker: string; title: ReactNode; children?: ReactNode; aside?: ReactNode; podium?: ReactNode }) {
  return (
    <header className="pband">
      <div className="pb-text">
        <span className="kicker">{kicker}</span>
        <h1 className="disp">{title}</h1>
        {children}
        {podium && aside}
      </div>
      {!podium && aside && <div className="pb-aside">{aside}</div>}
      {podium && <div className="pb-pod">{podium}</div>}
    </header>
  );
}
