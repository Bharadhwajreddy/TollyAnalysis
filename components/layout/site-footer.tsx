import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CONTACT_EMAIL } from "@/lib/constants/site";
import { date } from "@/lib/format";
import { tollyMeta } from "@/lib/tolly/view";

/** Each link: [href, label, shorter label for phones]. */
const COLS: { title: string; links: [string, string, string?][] }[] = [
  {
    title: "Explore",
    links: [
      ["/heroes", "All heroes"],
      ["/directors", "Directors"],
      ["/compare", "Compare heroes side by side", "Compare heroes"],
      ["/films", "Films"],
      ["/releases", "Every release, year by year", "Releases by year"],
    ],
  },
  { title: "About the data", links: [["/methodology", "How it works"], ["/annexure", "Film-by-film evidence"], ["/annexure/sources", "Data credits"], ["/annexure/photo-credits", "Photo credits"], ["/annexure/corrections", "Suggest a correction"]] },
  { title: "About us", links: [["/contact", "Contact"], ["/careers", "Careers"], ["/terms", "Terms of use"], ["/privacy", "Privacy"]] },
];

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div>
          <span className="kicker">Careers · context · evidence</span>
          <h2 className="disp">Argue with the numbers on your side.</h2>
          <p style={{ opacity: 0.75 }}>Every Telugu hero&rsquo;s career since 2000, film by film.</p>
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
                <li className="ft-mail">
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </li>
              )}
            </ul>
          </div>
        ))}
        <p className="fine">
          Scores are our opinion from our own research and formula. Independent and non-commercial; not affiliated with any studio or actor. Film data as of {date(tollyMeta.asOf)}. Sources are listed on the{" "}
          <Link href="/annexure/sources">data credits</Link> page.
        </p>
      </div>
    </footer>
  );
}
