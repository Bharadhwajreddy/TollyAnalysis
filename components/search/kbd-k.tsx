"use client";

import { useSyncExternalStore } from "react";

type Kind = "none" | "mac" | "pc";
const TOUCH = "(hover: none), (pointer: coarse)";
const read = (): Kind => (window.matchMedia(TOUCH).matches ? "none" : /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "mac" : "pc");
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(TOUCH);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * "⌘K" on Apple devices, "Ctrl K" elsewhere, and nothing on touch screens (a key chord means nothing there).
 * Checked in the browser; the server renders nothing, so a phone never shows the chip, even for a frame.
 */
export function KbdK({ className = "kbd k" }: { className?: string }) {
  const kind = useSyncExternalStore(subscribe, read, () => "none" as Kind);
  if (kind === "none") return null;
  return <kbd className={className}>{kind === "mac" ? "⌘K" : "Ctrl K"}</kbd>;
}
