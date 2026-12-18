import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CONTACT_EMAIL, YOUTUBE_URL } from "@/lib/constants/site";
import { date } from "@/lib/format";
import { tollyMeta } from "@/lib/tolly/view";

/** Each link: [href, label, shorter label for phones]. */
const COLS: { title: string; links: [string, string, string?][] }[] = [
  {
    title: "Jump to",
    links: [
      ["/heroes", "All heroes"],
      ["/directors", "Directors"],
      ["/compare", "Hero vs hero"],
      ["/films", "Films"],
      ["/friday", "Friday hub"],
      ["/calls", "Hit or flop calls", "Calls"],
      ["/releases", "Every release since 2000", "Releases"],
    ],
  },
  { title: "About the data", links: [["/methodology", "How it works"], ["/annexure", "Proof, film by film"], ["/annexure/sources", "Data credits"], ["/annexure/photo-credits", "Photo credits"], ["/annexure/corrections", "Suggest a correction"]] },
  { title: "About us", links: [["/contact", "Contact"], ["/careers", "Careers"], ["/terms", "Terms of use"], ["/privacy", "Privacy"]] },
];

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div>
          <span className="kicker">Fan-made · number-checked</span>
          <h2 className="disp">Next fan fight, bring receipts.</h2>
          <p style={{ opacity: 0.75 }}>Every hero, every Friday since 2000.</p>
          <div className="ft-theme">
            <span>Theme</span>
            <ThemeToggle />
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title} className={c.title === "About us" ? "ft-us" : undefined}>
            <span className="kicker">{c.title}</span>
            <ul>
              {c.links.map(([href, label, short]) => (
                <li key={href}>
                  <Link href={href}>
                    {short ? (
                      <>
                        <span className="ft-l">{label}</span>
                        <span className="ft-s">{short}</span>
                      </>
                    ) : (
                      label
                    )}
                  </Link>
                </li>
              ))}
              {c.title === "About us" && (
                <>
                  <li>
                    <a href={YOUTUBE_URL} rel="me noopener noreferrer" target="_blank">
                      YouTube
                    </a>
                  </li>
                  <li className="ft-mail">
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                  </li>
                </>
              )}
            </ul>
          </div>
        ))}
        <p className="fine">
          These scores are our opinion, from our own research and our own formula. We are independent and non-commercial. No studio, hero or fan club is behind us. Film data as of {date(tollyMeta.asOf)}. Sources on the{" "}
          <Link href="/annexure/sources">data credits</Link> page.
        </p>
      </div>
    </footer>
  );
}
