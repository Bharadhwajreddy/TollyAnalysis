"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ticketsHTML } from "@/components/home2/tickets";
import type { Outcome } from "@/lib/ledger-types";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/**
 * One shared tooltip for every [data-tip] element: follows the mouse; on touch, a tap shows it above the
 * element (without triggering the element's own action) and a tap elsewhere or a scroll hides it.
 * "Title: detail" renders the title in bold; data-tip-l5="hit,flop,…" adds a row of tickets.
 */
export function TipLayer() {
  const tip = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => {
    const el = tip.current;
    if (!el) return;
    let src: HTMLElement | null = null;
    let lastPointer = "mouse";
    const fill = (t: HTMLElement) => {
      const [a, ...b] = (t.dataset.tip ?? "").split(": ");
      const l5 = t.dataset.tipL5 ? ticketsHTML(t.dataset.tipL5.split(",").filter(Boolean) as Outcome[]) : "";
      el.innerHTML = (b.length ? `<b>${esc(a)}</b><span>${esc(b.join(": "))}</span>` : `<b>${esc(a)}</b>`) + l5;
    };
    const place = (cx: number, top: number, bottom: number) => {
      const r = el.getBoundingClientRect();
      const hdr = document.querySelector(".site")?.getBoundingClientRect().bottom ?? 0;
      const x = Math.max(8, Math.min(innerWidth - r.width - 8, cx - r.width / 2));
      let y = top - r.height - 10;
      if (y < hdr + 6) y = bottom + 10;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    };
    const hide = () => {
      el.classList.remove("on");
      src?.classList.remove("tip-src", "tipon");
      src = null;
    };
    const onDown = (e: PointerEvent) => {
      lastPointer = e.pointerType || "mouse";
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = (e.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (!t || !t.dataset.tip) {
        if (src || el.classList.contains("on")) hide();
        return;
      }
      if (t !== src) {
        fill(t);
        src = t;
      }
      el.classList.add("on");
      place(e.clientX, e.clientY - 4, e.clientY + 8);
    };
    const onClick = (e: MouseEvent) => {
      if (lastPointer === "mouse") return;
      const t = (e.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (!t || !t.dataset.tip) {
        if (src) hide();
        return;
      }
      // A second tap on a link marked data-tip-go opens it (the first tap only names it).
      if (t === src && t.dataset.tipGo !== undefined) return hide();
      e.stopPropagation();
      e.preventDefault();
      if (t === src) return hide();
      hide();
      fill(t);
      src = t;
      t.classList.add(t.matches(".pdot") ? "tipon" : "tip-src");
      el.classList.add("on");
      const r = t.getBoundingClientRect();
      place(r.left + r.width / 2, r.top, r.bottom);
    };
    const onScroll = () => {
      if (src && lastPointer !== "mouse") hide();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && src && hide();
    // Keyboard focus on a [data-tip] control (e.g. a scatter dot) shows its tooltip too.
    const onFocus = (e: FocusEvent) => {
      const t = (e.target as Element).closest?.<HTMLElement>("[data-tip]");
      if (!t || !t.dataset.tip || !(e.target as HTMLElement).matches(":focus-visible")) return;
      fill(t);
      src = t;
      el.classList.add("on");
      const r = t.getBoundingClientRect();
      place(r.left + r.width / 2, r.top, r.bottom);
    };
    const onBlur = () => src && lastPointer === "mouse" && hide();
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      window.removeEventListener("scroll", onScroll);
      hide();
    };
  }, [path]);
  return <div id="tip" ref={tip} role="tooltip" aria-hidden />;
}
