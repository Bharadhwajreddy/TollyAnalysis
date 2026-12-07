"use client";

import { Children, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { EASE, motionOK } from "@/components/home2/util";

/** A list that shows its first `n` items and opens to all of them; new items rise in. */
export function Clamp({ children, n, className, label, id }: { children: ReactNode; n: number; className: string; label: string; id: string }) {
  const items = Children.toArray(children);
  const [all, setAll] = useState(false);
  const box = useRef<HTMLUListElement>(null);
  const grew = useRef(false);
  useLayoutEffect(() => {
    if (!grew.current || !box.current || !motionOK()) return;
    grew.current = false;
    [...box.current.children].slice(n).forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: Math.min(i, 12) * 30, easing: EASE, fill: "backwards" }));
  }, [all, n]);
  return (
    <>
      <ul ref={box} className={className} id={id}>
        {all ? items : items.slice(0, n)}
      </ul>
      {items.length > n && (
        <div className="more">
          <button
            type="button"
            className="morebtn"
            aria-expanded={all}
            aria-controls={id}
            onClick={() => {
              grew.current = !all;
              setAll(!all);
            }}
          >
            <span className="arr" aria-hidden>
              ▾
            </span>
            <span className="t">{all ? "Show fewer" : `Show all ${items.length} ${label}`}</span>
          </button>
        </div>
      )}
    </>
  );
}
