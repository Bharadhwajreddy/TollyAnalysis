"use client";

/* eslint-disable @next/next/no-img-element -- tiny local thumbnails */
import { useRouter } from "next/navigation";
import { markNavigation } from "@/components/layout/motion-keeper";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Ticket } from "@/components/home2/tickets";
import { DUR } from "@/components/home2/util";
import type { Outcome } from "@/lib/ledger-types";
import { fold, rankMatches } from "@/lib/search";

type HeroHit = { k: "h"; s: string; n: string; i: string | null; r: number | null; x: number | null; f: number; ind?: string; a?: string[] };
type FilmHit = { k: "f"; s: string; n: string; y: number; o: Outcome; h: string; a?: string[] };
type DirHit = { k: "d"; s: string; n: string; i?: string | null; c: number; r: number | null; rk?: number | null; hi?: number; j?: number };
type Hit = HeroHit | FilmHit | DirHit;
interface Index {
  heroes: HeroHit[];
  films: FilmHit[];
  directors: DirHit[];
}

const PaletteCtx = createContext<{ open: (q?: string) => void }>({ open: () => {} });
export const usePalette = () => useContext(PaletteCtx);

let indexPromise: Promise<Index> | null = null;
const loadIndex = () =>
  (indexPromise ??= fetch("/api/search")
    .then((r) => r.json() as Promise<Index>)
    .catch((e) => {
      indexPromise = null;
      throw e;
    }));
/** Warm the index (e.g. on hover of a search button). */
export const prefetchSearch = () => void loadIndex().catch(() => {});

const RECENT_KEY = "ta-recent";
function readRecent(): Hit[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}
function pushRecent(h: Hit) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([h, ...readRecent().filter((x) => !(x.k === h.k && x.s === h.s))].slice(0, 4)));
  } catch {}
}

type Scored = { item: Hit; score: number; alias?: string };
const pick = <T extends Hit>(list: T[], q: string, max = Infinity) => rankMatches(list, q, max) as (Scored & { item: T })[];

/** The name with the typed text in bold ("pra" → <b>Pra</b>bhas), at a word start when there is one. */
function Marked({ name, q }: { name: string; q: string }) {
  const n = fold(q.trim());
  const t = fold(name);
  if (!n || t.length !== name.length) return <>{name}</>;
  const word = t.search(new RegExp(`(^|[\\s:.-])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  const at = word >= 0 ? (word === 0 && t.startsWith(n) ? 0 : word + 1) : t.indexOf(n);
  if (at < 0) return <>{name}</>;
  return (
    <>
      {name.slice(0, at)}
      <mark>{name.slice(at, at + n.length)}</mark>
      {name.slice(at + n.length)}
    </>
  );
}
const FILMS_SHOWN = 4;

const href = (h: Hit) => (h.k === "h" ? `/hero/${h.s}` : h.k === "f" ? `/film/${h.s}` : `/director/${h.s}`);
const initials = (n: string) =>
  n
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
const sub = (h: Hit) =>
  h.k === "h"
    ? h.r
      ? `No. ${h.r} · Tolly Index ${h.x?.toFixed(1)}`
      : `${h.f} ${h.f === 1 ? "film" : "films"} · not ranked yet`
    : h.k === "d"
      ? `${h.rk ? `No. ${h.rk} director · ` : `${h.c} ${h.c === 1 ? "film" : "films"} · `}${h.j ? `${h.hi} of ${h.j} hits` : "no verdicts yet"}`
      : `${h.y}${h.h ? ` · ${h.h}` : ""}`;

/**
 * ⌘K / Ctrl-K / "/" or any search button opens it. Heroes, directors and films, arrow keys and Enter;
 * a result opens its page. The index loads on first open (or on hover of a search button).
 */
export function PaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [initial, setInitial] = useState("");
  const open = useCallback((q = "") => {
    setInitial(q);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <PaletteCtx.Provider value={{ open }}>
      {children}
      {isOpen && <Palette initial={initial} onClose={() => setOpen(false)} />}
    </PaletteCtx.Provider>
  );
}

function Palette({ initial, onClose }: { initial: string; onClose: () => void }) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState(initial);
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [out, setOut] = useState(false);
  const [recent] = useState(readRecent);
  const [allFilms, setAllFilms] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restore.current = document.activeElement as HTMLElement;
    input.current?.focus({ preventScroll: true });
    loadIndex()
      .then(setIndex)
      .catch(() => setFailed(true));
    document.documentElement.classList.add("locked");
    return () => {
      document.documentElement.classList.remove("locked");
      if (restore.current?.isConnected) restore.current.focus({ preventScroll: true });
    };
  }, []);

  const close = useCallback(() => {
    if (out) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onClose();
    setOut(true);
    setTimeout(onClose, DUR.fast);
  }, [out, onClose]);

  const { groups, aliasOf } = useMemo((): { groups: { title: string; items: Hit[]; more?: number; total?: number }[]; aliasOf: Map<Hit, string> } => {
    const aliasOf = new Map<Hit, string>();
    if (!q.trim()) {
      const top = index?.heroes.filter((h) => h.r).slice(0, 6) ?? [];
      return { aliasOf, groups: [...(recent.length ? [{ title: "Recent", items: recent }] : []), { title: "Top heroes", items: top.filter((t) => !recent.some((r) => r.k === "h" && r.s === t.s)) }].filter((g) => g.items.length) };
    }
    if (!index) return { aliasOf, groups: [] };
    const heroes = pick(index.heroes, q, 4);
    const dirs = pick(index.directors, q, 3);
    const films = pick(index.films, q);
    for (const r of [...heroes, ...dirs, ...films]) if (r.alias) aliasOf.set(r.item, r.alias);
    const items = (rs: Scored[]) => rs.map((r) => r.item);
    // The group holding the best match comes first ("og" opens on the film, not a director called Yogi); ties keep heroes, directors, films.
    const groups = [
      { title: "Heroes", items: items(heroes), best: heroes[0]?.score ?? 0 },
      { title: "Directors", items: items(dirs), best: dirs[0]?.score ?? 0 },
      { title: "Films", items: items(allFilms ? films.slice(0, 40) : films.slice(0, FILMS_SHOWN)), more: allFilms ? 0 : Math.max(0, films.length - FILMS_SHOWN), total: films.length, best: films[0]?.score ?? 0 },
    ]
      .filter((g) => g.items.length)
      .sort((a, b) => b.best - a.best);
    return { aliasOf, groups };
  }, [q, index, recent, allFilms]);
  const flat = groups.flatMap((g) => g.items as Hit[]);
  const safe = Math.min(active, Math.max(0, flat.length - 1));

  useEffect(() => {
    list.current?.querySelector(`[data-i="${safe}"]`)?.scrollIntoView({ block: "nearest" });
  }, [safe]);

  const go = (h: Hit) => {
    pushRecent(h);
    restore.current = null;
    onClose();
    markNavigation(href(h));
    router.push(href(h));
  };

  let i = -1;
  return createPortal(
    <div
      className={`pal${out ? " out" : ""}`}
      onKeyDown={(e) => {
        if (e.key !== "Tab" || !box.current) return;
        const els = [...box.current.querySelectorAll<HTMLElement>("input, button")].filter((el) => el.offsetParent !== null);
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
    >
      <div className="pal-back" onClick={close} aria-hidden />
      <div ref={box} className="pal-box" role="dialog" aria-modal="true" aria-label="Search">
        <div className="pal-in">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" strokeLinecap="round" />
          </svg>
          <input
            ref={input}
            type="search"
            enterKeyHint="go"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            placeholder="Hero, film or director…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAllFilms(false);
              setActive(0);
              if (list.current) list.current.scrollTop = 0;
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (flat.length) setActive((a) => (Math.min(a, flat.length - 1) + (e.key === "ArrowDown" ? 1 : flat.length - 1)) % flat.length);
              } else if (e.key === "Enter" && flat[safe]) {
                e.preventDefault();
                go(flat[safe]);
              } else if (e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
            role="combobox"
            aria-expanded
            aria-controls={`${id}-list`}
            aria-activedescendant={flat.length ? `${id}-${safe}` : undefined}
            aria-label="Search heroes, directors and films"
          />
          <kbd className="kbd">Esc</kbd>
          <button className="pal-x" type="button" onClick={close}>
            Cancel
          </button>
        </div>
        <div ref={list} className="pal-list" id={`${id}-list`} role="listbox" aria-label="Results">
          {q.trim() && index && !flat.length ? <p className="empty">Nothing called &ldquo;{q}&rdquo; in our books. Telugu spellings wander a lot. Try fewer letters?</p> : null}
          {!index && !failed && q.trim() ? <p className="empty">Loading…</p> : null}
          {failed ? <p className="empty">Search didn&rsquo;t load. Check your connection and try again.</p> : null}
          {groups.map((g) => (
            <div key={g.title} role="group" aria-label={g.title}>
              <div className="grp" aria-hidden>
                {g.title}
              </div>
              {(g.items as Hit[]).map((h) => {
                i++;
                const me = i;
                const on = me === safe;
                return (
                  <button key={`${h.k}-${h.s}`} id={`${id}-${me}`} data-i={me} type="button" role="option" aria-selected={on} className={on ? "on" : undefined} onMouseMove={() => me !== safe && setActive(me)} onClick={() => go(h)}>
                    {h.k === "h" ? (
                      h.i ? (
                        <img src={h.i} alt="" width={34} height={34} />
                      ) : (
                        <span className="mono">{initials(h.n)}</span>
                      )
                    ) : h.k === "d" ? (
                      h.i ? (
                        <img className="dimg" src={h.i} alt="" width={34} height={34} />
                      ) : (
                        <span className="mono sq">{initials(h.n)}</span>
                      )
                    ) : (
                      <span className="ficon">
                        <Ticket o={h.o} />
                      </span>
                    )}
                    <span>
                      <b>{q.trim() ? <Marked name={h.n} q={q} /> : h.n}</b>
                      <small>
                        {aliasOf.has(h) ? `“${aliasOf.get(h)}” · ` : ""}
                        {sub(h)}
                      </small>
                    </span>
                  </button>
                );
              })}
              {g.more ? (
                <button type="button" className="pal-more" onClick={() => setAllFilms(true)}>
                  See all {g.total} films
                </button>
              ) : null}
            </div>
          ))}
        </div>
        <div className="pal-foot" aria-hidden>
          <span>↑ ↓ to move</span>
          <span>↵ to open</span>
          <span>⌘K or / anywhere</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
