import type { ReactNode } from "react";

/**
 * Copy that depends on the pointer: `touch` on phones and tablets, `mouse` where there is a fine pointer that
 * can hover. Both are in the HTML and CSS shows one (app/pages2.css), so nothing shifts after hydration.
 */
export function ByPointer({ touch, mouse }: { touch: ReactNode; mouse: ReactNode }) {
  return (
    <>
      <span className="by-touch">{touch}</span>
      <span className="by-mouse">{mouse}</span>
    </>
  );
}
