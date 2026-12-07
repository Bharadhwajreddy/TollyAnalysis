"use client";

import { useSyncExternalStore } from "react";

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** "⌘K" on Apple devices, "Ctrl K" elsewhere (hidden on touch screens by CSS). */
export function KbdK({ className = "kbd k" }: { className?: string }) {
  const mac = useSyncExternalStore(
    () => () => {},
    isMac,
    () => true,
  );
  return <kbd className={className}>{mac ? "⌘K" : "Ctrl K"}</kbd>;
}
