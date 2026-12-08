import type { Metadata } from "next";
import Link from "next/link";
import { SearchField } from "@/components/search/search-field";

export const metadata: Metadata = {
  title: { absolute: "Show cancelled · Tollywood Analysis" },
  description: "This show got cancelled: no film, hero or director lives at this address. Search for the one you came for.",
};

export default function NotFound() {
  return (
    <div className="wrap pg">
      <section className="card oops" aria-labelledby="nf-h">
        <span className="code" aria-hidden>
          404
        </span>
        <span className="kicker" style={{ marginTop: 18 }}>
          Page not found
        </span>
        <h1 id="nf-h" className="disp" style={{ margin: 0, fontSize: "clamp(34px, 5vw, 56px)", lineHeight: 1 }}>
          This show got cancelled.
        </h1>
        <p className="muted" style={{ maxWidth: "56ch", fontSize: 16, margin: "14px 0 0" }}>
          No film, hero or director lives at this address. The link may be old, or the page moved to another screen. Search for what you came for:
        </p>
        <div style={{ marginTop: 18, maxWidth: 520 }}>
          <SearchField />
        </div>
        <div className="btnrow" style={{ padding: 0, marginTop: 26 }}>
          <Link href="/" className="pbtn pri">
            Home
          </Link>
          <Link href="/heroes" className="pbtn">
            All heroes
          </Link>
          <Link href="/directors" className="pbtn">
            Directors
          </Link>
          <Link href="/releases" className="pbtn">
            Releases
          </Link>
        </div>
      </section>
    </div>
  );
}
