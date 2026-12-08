"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { THEME_KEY } from "@/lib/theme";

type Theme = "system" | "light" | "dark";
const KEY = THEME_KEY;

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

const ICONS: Record<Theme, React.ReactNode> = {
  light: (
    <>
      <circle cx="10" cy="10" r="3.6" />
      <path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
    </>
  ),
  dark: <path d="M16.5 12.3A7 7 0 0 1 7.7 3.5a7 7 0 1 0 8.8 8.8Z" />,
  // Half sun, half moon: "follows your device", read as light or dark at a glance (a monitor glyph was not).
  system: (
    <>
      <circle cx="10" cy="10" r="4.6" />
      <path d="M10 5.4a4.6 4.6 0 0 0 0 9.2Z" fill="currentColor" />
      <path d="M10 1.8v1.6M10 16.6v1.6M16.6 10h1.6M14.8 5.2l1.1-1.1M14.8 14.8l1.1 1.1" />
    </>
  ),
};
const Icon = ({ t }: { t: Theme }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {ICONS[t]}
  </svg>
);
const useTheme = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => "system" as Theme,
  );

/**
 * The header's theme switch (top right on every screen): one icon button showing the current choice, opening a
 * small menu of Light / Dark / System. A menu button in the ARIA sense: arrows move, Enter or Space picks, Escape or
 * Tab closes, focus goes back to the button. The new theme is revealed in a circle growing from the button.
 */
export function ThemeMenu() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = () => [...(menu.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [])];
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) btn.current?.focus({ preventScroll: true });
  };
  const pick = (t: Theme) => {
    // The menu is gone before the old theme's picture is taken, so only the page is revealed in the circle.
    flushSync(() => setOpen(false));
    btn.current?.focus({ preventScroll: true });
    if (t !== theme && btn.current) write(t, at({ currentTarget: btn.current }));
  };
  const focusAt = (i: number) => {
    const els = items();
    els[(i + els.length) % els.length]?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const els = items();
    (els.find((e) => e.getAttribute("aria-checked") === "true") ?? els[0])?.focus();
    const onDown = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setDark(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const label = OPTIONS.find((o) => o.value === theme)!.label;
  const now = theme === "system" ? `System (${dark ? "dark" : "light"} now)` : label;
  return (
    <div className="tmenu">
      <button
        ref={btn}
        type="button"
        className="tbtn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="tmenu-list"
        aria-label={`Theme: ${now}`}
        title={`Theme: ${now}`}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon t={theme} />
      </button>
      <div
        ref={menu}
        id="tmenu-list"
        className={`tlist${open ? " open" : ""}`}
        role="menu"
        aria-label="Colour theme"
        hidden={!open}
        onKeyDown={(e) => {
          const els = items();
          const i = els.indexOf(document.activeElement as HTMLButtonElement);
          if (e.key === "ArrowDown") focusAt(i + 1);
          else if (e.key === "ArrowUp") focusAt(i - 1);
          else if (e.key === "Home") focusAt(0);
          else if (e.key === "End") focusAt(-1);
          else if (e.key === "Escape") close(true);
          else if (e.key === "Tab") return close(false);
          else return;
          e.preventDefault();
        }}
      >
        {OPTIONS.map((o) => (
          <button key={o.value} type="button" role="menuitemradio" aria-checked={theme === o.value} tabIndex={-1} onClick={() => pick(o.value)}>
            <Icon t={o.value} />
            <span>
              {o.label}
              {o.value === "system" && <small>Follows your device</small>}
            </span>
            <svg className="tick" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m4.5 10.5 3.5 3.5 7.5-8" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
