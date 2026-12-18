"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ThemeMenu } from "@/components/layout/theme-toggle";
import { prefetchSearch, usePalette } from "@/components/search/command-palette";
import { KbdK } from "@/components/search/kbd-k";

const NAV = [
  { href: "/heroes", label: "Heroes", match: ["/heroes", "/hero/"] },
  { href: "/directors", label: "Directors", match: ["/directors", "/director/"] },
  { href: "/compare", label: "Compare", match: ["/compare"] },
  { href: "/friday", label: "Friday", match: ["/friday"] },
];
const MENU = [
  { href: "/", label: "Home", note: "Leaderboard and this Friday’s films", icon: "M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1Z" },
  { href: "/heroes", label: "Heroes", note: "Where does your hero stand?", icon: "M10 9.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4ZM3.8 17c.6-3.2 3.1-5 6.2-5s5.6 1.8 6.2 5" },
  { href: "/directors", label: "Directors", note: "The men who make the hits", icon: "M3 8h14v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 8l1.2-4 13 1.4L17 8M7.5 4.4 6.6 8M12 4.9 11.2 8" },
  { href: "/compare", label: "Compare", note: "Your hero vs his rivals", icon: "M6 3v14M14 3v14M3 7h6M11 13h6" },
  { href: "/films", label: "Films", note: "Cult classics and collection kings", icon: "M4 3h12v14H4ZM4 7h12M4 13h12M7 3v4M7 13v4M13 3v4M13 13v4" },
  { href: "/friday", label: "Friday hub", note: "Collections and OTT dates", icon: "M4 5h12v11H4ZM4 8.5h12M7.5 3v3.5M12.5 3v3.5M7 11.5h2M11 11.5h2M7 14h2" },
  { href: "/calls", label: "Calls", note: "Hit or flop? Call it before Friday", icon: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM7 10.2l2.1 2.1L13.2 8" },
  { href: "/releases", label: "Releases", note: "Every Friday since 2000", icon: "M4 5h12v11H4ZM4 8.5h12M7.5 3v3.5M12.5 3v3.5" },
  { href: "/methodology", label: "How it works", note: "What goes into the score", icon: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM8 8a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5M10 14v.2" },
];

const isActive = (path: string, match: string[]) => match.some((m) => (m.endsWith("/") ? path.startsWith(m) : path === m || path.startsWith(`${m}/`)));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The header: logo, three destinations (a soft highlight slides between them on hover, an accent underline
 * marks the current one), search with its shortcut, "How it works" and, top right on every screen, the theme switch.
 * Phones: logo, search, theme and a menu sheet.
 */
export function SiteHeader() {
  const path = usePathname();
  const { open } = usePalette();
  const nav = useRef<HTMLElement>(null);
  const hl = useRef<HTMLSpanElement>(null);
  const ul = useRef<HTMLSpanElement>(null);
  const site = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menu = menuAt === path;
  const current = NAV.find((n) => isActive(path, n.match))?.href ?? null;
  const howOn = path === "/methodology";

  const placeUl = useCallback(() => {
    const u = ul.current;
    const on = nav.current?.querySelector<HTMLElement>(`a[data-href="${current}"]`);
    if (!u) return;
    if (!on) {
      u.style.opacity = "0";
      return;
    }
    u.style.opacity = "1";
    u.style.left = `${on.offsetLeft + 12}px`;
    u.style.width = `${on.offsetWidth - 24}px`;
  }, [current]);
  useLayoutEffect(placeUl, [placeUl]);
  useEffect(() => {
    document.fonts?.ready.then(placeUl);
    window.addEventListener("resize", placeUl);
    return () => window.removeEventListener("resize", placeUl);
  }, [placeUl]);

  const hover = (a: HTMLElement | null) => {
    const h = hl.current;
    if (!h) return;
    if (!a) {
      h.style.opacity = "0";
      return;
    }
    h.style.left = `${a.offsetLeft}px`;
    h.style.width = `${a.offsetWidth}px`;
    h.style.opacity = "1";
  };

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const closeMenu = useCallback((refocus = true) => {
    setMenuAt(null);
    if (refocus && sheet.current?.contains(document.activeElement)) menuBtn.current?.focus({ preventScroll: true });
  }, []);

  // The open menu locks the page, traps focus and closes on Escape, a tap on the scrim, or a wide screen.
  useEffect(() => {
    if (!menu) return;
    document.documentElement.classList.add("locked");
    const t = setTimeout(() => sheet.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
      if (e.key === "Tab" && site.current) {
        const els = [...site.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter((el) => el.offsetParent !== null);
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const mq = window.matchMedia("(min-width: 721px)");
    const onWide = () => mq.matches && closeMenu(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => {
      clearTimeout(t);
      document.documentElement.classList.remove("locked");
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [menu, closeMenu]);

  /* Same-page anchors scroll smoothly under the sticky header. */
  const onAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href !== "/" || path !== "/") return;
    e.preventDefault();
    closeMenu(false);
    window.scrollTo({ top: 0, behavior: reduced() ? "instant" : "smooth" });
  };

  return (
    <>
      <header ref={site} className={`site${scrolled ? " scrolled" : ""}`} style={{ viewTransitionName: "site-header" }}>
        <div className="wrap">
          <Link className="logo" href="/" aria-label="Tollywood Analysis home" onClick={(e) => onAnchor(e, "/")}>
            <b aria-hidden>
              TA<i>.</i>
            </b>
            <span aria-hidden>
              Tollywood
              <br />
              Analysis
            </span>
          </Link>
          <nav ref={nav} className="nav" aria-label="Main" onMouseLeave={() => hover(null)}>
            <span ref={hl} className="hl" aria-hidden />
            <span ref={ul} className="ul" aria-hidden />
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} data-href={n.href} className={current === n.href ? "on" : undefined} aria-current={current === n.href ? "page" : undefined} onMouseEnter={(e) => hover(e.currentTarget)}>
                {n.label}
              </Link>
            ))}
          </nav>
          <button className="hsearch" type="button" onClick={() => open()} onMouseEnter={prefetchSearch} onFocus={prefetchSearch} aria-label="Search heroes, films and directors">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 4 4" strokeLinecap="round" />
            </svg>
            <span>Search</span>
            <KbdK />
          </button>
          <Link className="how" href="/methodology" aria-current={howOn ? "page" : undefined}>
            How it works
          </Link>
          <ThemeMenu />
          <button ref={menuBtn} className="menu-btn" type="button" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="msheet" onClick={() => (menu ? closeMenu() : setMenuAt(path))}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path className="m1" d="M3 6h14" />
              <path className="m2" d="M3 10h14" />
              <path className="m3" d="M3 14h14" />
            </svg>
          </button>
        </div>
        <nav ref={sheet} className={`msheet${menu ? " open" : ""}`} id="msheet" aria-label="Menu" aria-hidden={!menu || undefined} inert={!menu || undefined}>
          {MENU.map((m) => {
            const on = m.href === "/" ? path === "/" : path === m.href || path.startsWith(`${m.href}/`) || (m.href === "/heroes" && path.startsWith("/hero/")) || (m.href === "/directors" && path.startsWith("/director/"));
            return (
              <Link key={m.href} href={m.href} aria-current={on ? "page" : undefined} onClick={(e) => (m.href === "/" ? onAnchor(e, "/") : closeMenu(false))}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={m.icon} />
                </svg>
                <span>
                  {m.label}
                  <small>{m.note}</small>
                </span>
              </Link>
            );
          })}
        </nav>
      </header>
      <div className={`scrim${menu ? " on" : ""}`} aria-hidden onClick={() => closeMenu()} />
    </>
  );
}
