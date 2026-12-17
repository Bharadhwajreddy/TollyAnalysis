"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { motionOK } from "@/components/home2/util";

/**
 * A segmented control with one pill that glides (transform) to the picked button. It is always one row: on a
 * narrow screen it scrolls sideways (with a fade on the edge that has more) and keeps the picked option in view.
 * `radio` gives arrow-key radiogroup semantics; otherwise toggle buttons with aria-pressed.
 */
/** Marks which edges of a scrolling control have more options beyond them (drives the fade mask). */
function edges(el: HTMLElement) {
  const more = el.scrollWidth > el.clientWidth + 1;
  el.toggleAttribute("data-fl", more && el.scrollLeft > 1);
  el.toggleAttribute("data-fr", more && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
}
/** Scrolls the control (never the page) so the picked option is fully visible, with a little room beyond it. */
function reveal(el: HTMLElement | null, b: HTMLElement, smooth: boolean) {
  if (!el || el.scrollWidth <= el.clientWidth + 1) return;
  const pad = 28;
  const l = b.offsetLeft - pad;
  const r = b.offsetLeft + b.offsetWidth + pad - el.clientWidth;
  const to = el.scrollLeft > l ? l : el.scrollLeft < r ? r : null;
  if (to !== null) el.scrollTo({ left: Math.max(0, to), behavior: smooth && motionOK() ? "smooth" : "instant" });
}

export function Seg<K extends string>({
  options,
  value,
  onChange,
  radio = false,
  label,
  className = "",
  id,
}: {
  /** `n`: an optional count shown after the label (e.g. how many rows the option would leave). */
  options: readonly { k: K; label: string; n?: number }[];
  value: K;
  onChange: (k: K) => void;
  radio?: boolean;
  label: string;
  className?: string;
  id?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const place = useCallback(
    (go: boolean) => {
      const b = box.current?.querySelector<HTMLButtonElement>(`button[data-k="${value}"]`);
      const p = pill.current;
      // Nothing picked here (the value lives in another control): no pill.
      if (p) p.style.opacity = b ? "" : "0";
      if (!b || !p || !b.offsetWidth) return;
      p.classList.toggle("go", go && motionOK());
      p.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      p.style.width = `${b.offsetWidth}px`;
      p.style.height = `${b.offsetHeight}px`;
      reveal(box.current, b, go);
    },
    [value],
  );

  useLayoutEffect(() => {
    place(placed.current);
    placed.current = true;
  }, [place]);
  // Counts change the buttons' widths: the pill follows without gliding.
  const counts = options.map((o) => o.n ?? "").join();
  useLayoutEffect(() => {
    if (placed.current) place(false);
  }, [counts, place]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      place(false);
      edges(el);
    });
    ro.observe(el);
    document.fonts?.ready.then(() => place(false));
    const onScroll = () => edges(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, [place]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    e.preventDefault();
    const i = Math.max(0, options.findIndex((o) => o.k === value));
    const n = options[(i + (/Right|Down/.test(e.key) ? 1 : options.length - 1)) % options.length];
    onChange(n.k);
    box.current?.querySelector<HTMLButtonElement>(`button[data-k="${n.k}"]`)?.focus();
  };

  return (
    <div ref={box} id={id} className={`seg scroll-row ${className}`} role={radio ? "radiogroup" : "group"} aria-label={label} onKeyDown={onKey}>
      <span ref={pill} className="pill" aria-hidden />
      {options.map((o, i) => {
        const on = o.k === value;
        const none = !options.some((x) => x.k === value);
        return (
          <button
            key={o.k}
            type="button"
            data-k={o.k}
            role={radio ? "radio" : undefined}
            aria-checked={radio ? on : undefined}
            aria-pressed={radio ? undefined : on}
            tabIndex={radio ? (on || (none && i === 0) ? 0 : -1) : undefined}
            onClick={() => !on && onChange(o.k)}
          >
            {o.label}
            {o.n !== undefined && (
              <em className="segn">
                <span className="sr">, </span>
                {o.n}
              </em>
            )}
          </button>
        );
      })}
    </div>
  );
}
