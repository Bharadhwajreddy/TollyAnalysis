"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const ANNEXURE_SECTIONS = [
  { href: "/annexure/heroes", label: "Film-by-film evidence" },
  { href: "/annexure/sources", label: "Data credits" },
  { href: "/annexure/registry", label: "Hero registry" },
  { href: "/annexure/coverage", label: "Data coverage" },
  { href: "/annexure/changelog", label: "What changed" },
  { href: "/annexure/corrections", label: "Suggest a correction" },
  { href: "/annexure/photo-credits", label: "Photo credits" },
];

/** Marks the edges of the phone's sideways list that have more beyond them (drives the fade in app/pages2.css). */
function edges(el: HTMLElement) {
  const more = el.scrollWidth > el.clientWidth + 1;
  el.toggleAttribute("data-fl", more && el.scrollLeft > 1);
  el.toggleAttribute("data-fr", more && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
}

export function AnnexureNav() {
  const pathname = usePathname() ?? "";
  const list = useRef<HTMLUListElement>(null);
  // On phones the sections scroll sideways: keep the current one in view (without moving the page).
  useEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const a = ul.querySelector<HTMLElement>('[aria-current="page"]');
    if (a && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2;
    edges(ul);
    const on = () => edges(ul);
    ul.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      ul.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [pathname]);
  const items = [{ href: "/annexure", label: "Overview" }, ...ANNEXURE_SECTIONS];
  return (
    <nav aria-label="Annexure sections" className="card anx-nav">
      <ul ref={list}>
        {items.map((s) => {
          const active = s.href === "/annexure" ? pathname === "/annexure" : pathname.startsWith(s.href);
          return (
            <li key={s.href}>
              <Link href={s.href} aria-current={active ? "page" : undefined}>
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
