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
function write(t: Theme) {
  if (t === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  try {
    if (t === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, t);
  } catch {}
  listeners.forEach((l) => l());
}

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
        write(n);
        box.current?.querySelector<HTMLButtonElement>(`button[data-k="${n}"]`)?.focus();
      }}
    >
      <span ref={pill} className="pill" aria-hidden />
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" role="radio" data-k={o.value} aria-checked={theme === o.value} tabIndex={theme === o.value ? 0 : -1} onClick={() => write(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
