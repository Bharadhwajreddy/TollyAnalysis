"use client";

import "./share.css";
import { useEffect, useId, useRef, useState } from "react";
import { cardFileName, cardPath, sharePath, type CardKind, type CardParams } from "@/lib/og/site";

/** Phones (and any browser that can) share the picture itself; the rest get Download image and Copy link. */
function canShareFiles(): boolean {
  try {
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([new Uint8Array(1)], "card.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10 12.5V3M6.5 6.5 10 3l3.5 3.5M4 10.5v5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-5" />
  </svg>
);

/**
 * One Share button for every card. A tap shares the PNG card through the phone's share sheet (WhatsApp,
 * Instagram…) when the browser can share files; otherwise it opens a small menu with Download image, Copy link
 * and, where the browser has a share sheet for links, Share link. The link unfurls with the same card.
 */
export function ShareButton({
  kind,
  params = {},
  title,
  text,
  label = "Share",
  className,
  align = "start",
}: {
  kind: CardKind;
  params?: CardParams;
  title: string;
  text: string;
  label?: string;
  /** Classes for the trigger, to match the buttons beside it; without them it gets the plain pill look. */
  className?: string;
  /** "end" when the button sits at the right edge: the menu opens leftwards. */
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkShare, setLinkShare] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const card = cardPath(kind, params, "story");
  const file = useRef<{ card: string; p: Promise<File | null> } | null>(null);
  const fileName = cardFileName(kind, params);

  const link = () => `${location.origin}${sharePath(kind, params)}`;
  /* Fetched on hover or focus, so the share sheet opens straight away on the tap (browsers want it quick). */
  const getFile = () => {
    if (file.current?.card !== card)
      file.current = {
        card,
        p: fetch(card)
          .then((r) => (r.ok ? r.blob() : null))
          .then((b) => (b ? new File([b], fileName, { type: "image/png" }) : null))
          .catch(() => null),
      };
    return file.current.p;
  };
  const warm = () => {
    if (canShareFiles()) void getFile();
  };

  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(null), 2600);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    root.current?.querySelector<HTMLElement>(".shr-menu a, .shr-menu button")?.focus();
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const close = (focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  };

  const onShare = async () => {
    if (open) return close();
    if (canShareFiles()) {
      setBusy(true);
      const f = await getFile();
      setBusy(false);
      if (f && navigator.canShare?.({ files: [f] })) {
        try {
          await navigator.share({ files: [f], title, text: `${text} ${link()}` });
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return;
        }
      }
    }
    setLinkShare(typeof navigator.share === "function");
    setOpen(true);
  };

  const copy = async () => {
    const url = link();
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied. Paste it in the group chat.");
    } catch {
      setStatus(url);
    }
    close();
  };

  const shareLink = async () => {
    try {
      await navigator.share({ title, text, url: link() });
    } catch {
      /* cancelled */
    }
    close();
  };

  return (
    <span
      className={align === "end" ? "shr end" : "shr"}
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={btn}
        type="button"
        className={className ?? "shr-btn"}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-busy={busy || undefined}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={onShare}
        data-card={card}
      >
        <ShareIcon />
        {label}
      </button>
      {open ? (
        <span className="shr-menu" id={menuId} role="group" aria-label="Share options">
          <a href={card} download={fileName} onClick={() => setTimeout(() => close(), 0)}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 3v9.5M6.5 9 10 12.5 13.5 9M4 14.5v1A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-1" />
            </svg>
            Download image
          </a>
          <button type="button" onClick={copy}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
              <path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" />
            </svg>
            Copy link
          </button>
          {linkShare ? (
            <button type="button" onClick={shareLink}>
              <ShareIcon />
              Share link
            </button>
          ) : null}
        </span>
      ) : null}
      <span className={`shr-toast${status ? " on" : ""}`} role="status" aria-live="polite">
        {status}
      </span>
    </span>
  );
}
