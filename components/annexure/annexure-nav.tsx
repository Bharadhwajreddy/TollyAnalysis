"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const ANNEXURE_SECTIONS = [
  { href: "/annexure/registry", label: "2. Hero Registry" },
  { href: "/annexure/heroes", label: "3–4. Hero detail & filmography" },
  { href: "/annexure/sources", label: "5. Data credits" },
  { href: "/annexure/coverage", label: "6. Data Coverage" },
  { href: "/annexure/changelog", label: "7. Change Log" },
  { href: "/annexure/corrections", label: "8. Suggest a Correction" },
  { href: "/annexure/photo-credits", label: "Photo credits" },
];

export function AnnexureNav() {
  const pathname = usePathname() ?? "";
  const list = useRef<HTMLUListElement>(null);
  // On phones the sections scroll sideways: keep the current one in view (without moving the page).
  useEffect(() => {
    const ul = list.current;
    const a = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (ul && a && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2;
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
