"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";
const KEY = "ta-theme";

/** Runs before first paint (inlined in the layout) so a saved theme never flashes. */
export const THEME_GUARD = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();
function read(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}
function apply(t: Theme) {
  if (t === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  try {
    if (t === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * Switches the theme in one step: every colour changes in the same frame (per-element colour transitions are off
 * while it happens), and where the browser can, the new theme is revealed in a circle growing from the button.
 * Every pixel is always fully old or fully new, so no text is ever drawn half-way between two themes.
 */
function write(t: Theme, from?: { x: number; y: number }) {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const swap = () => {
    root.classList.add("theming");
    apply(t);
    void root.offsetWidth; // settle the new colours before anything is painted
  };
  const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theming", "vt-theme")));
  if (reduced || typeof document.startViewTransition !== "function") {
    swap();
    settle();
    return;
  }
  const x = from?.x ?? innerWidth / 2;
  const y = from?.y ?? innerHeight / 2;
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.classList.add("vt-theme");
  const vt = document.startViewTransition(swap);
  vt.finished.finally(settle);
}
const at = (e: { currentTarget: HTMLElement }) => {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

/** Light / Dark / System. System follows the device; a choice is remembered on this device. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => "system" as Theme,
  );
  const box = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const b = box.current?.querySelector<HTMLButtonElement>(`button[data-k="${theme}"]`);
    const p = pill.current;
    if (!b || !p || !b.offsetWidth) return;
    p.classList.toggle("go", placed.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    p.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    p.style.width = `${b.offsetWidth}px`;
    p.style.height = `${b.offsetHeight}px`;
    placed.current = true;
  }, [theme]);
  return (
    <div
      ref={box}
      className="tt"
      role="radiogroup"
      aria-label="Colour theme"
      onKeyDown={(e) => {
        if (!/^Arrow(Left|Right)$/.test(e.key)) return;
        e.preventDefault();
        const i = OPTIONS.findIndex((o) => o.value === theme);
        const n = OPTIONS[(i + (e.key === "ArrowRight" ? 1 : OPTIONS.length - 1)) % OPTIONS.length].value;
        const b = box.current?.querySelector<HTMLButtonElement>(`button[data-k="${n}"]`);
        write(n, b ? at({ currentTarget: b }) : undefined);
        b?.focus();
      }}
    >
      <span ref={pill} className="pill" aria-hidden />
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" role="radio" data-k={o.value} aria-checked={theme === o.value} tabIndex={theme === o.value ? 0 : -1} onClick={(e) => o.value !== theme && write(o.value, at(e))}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
