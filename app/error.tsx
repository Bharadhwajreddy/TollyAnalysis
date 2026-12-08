"use client";

import Link from "next/link";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="wrap pg">
      <section className="card oops" aria-labelledby="err-h">
        <span className="kicker">Interval</span>
        <h1 id="err-h" className="disp" style={{ margin: 0, fontSize: "clamp(34px, 5vw, 56px)", lineHeight: 1 }}>
          Projector trouble. Our fault.
        </h1>
        <p className="muted" style={{ maxWidth: "56ch", fontSize: 16, margin: "14px 0 0" }}>
          The page didn&rsquo;t load. Give it another go, and if the reel keeps snapping, tell us and we&rsquo;ll fix it.
        </p>
        <div className="btnrow" style={{ padding: 0, marginTop: 22 }}>
          <button type="button" onClick={() => retry()} className="pbtn pri">
            Try again
          </button>
          <Link href="/" className="pbtn">
            Go home
          </Link>
          <Link href="/contact" className="pbtn">
            Report it
          </Link>
        </div>
      </section>
    </div>
  );
}
