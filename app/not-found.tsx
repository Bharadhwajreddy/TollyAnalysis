import Link from "next/link";
import { SearchField } from "@/components/search/search-field";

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
          No film by that name. No hero either.
        </h1>
        <p className="muted" style={{ maxWidth: "56ch", fontSize: 16, margin: "14px 0 0" }}>
          The page you followed doesn&rsquo;t exist, or it moved. Search for what you were after:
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
