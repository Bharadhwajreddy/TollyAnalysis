"use client";

import { useEffect } from "react";

/** Share links land here for their preview card; people go straight on to the page itself. */
export function Bounce({ to }: { to: string }) {
  useEffect(() => {
    location.replace(to);
  }, [to]);
  return null;
}
