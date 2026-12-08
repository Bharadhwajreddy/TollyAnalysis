import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";

export const metadata: Metadata = { title: "Annexure & Sources", description: "The receipts behind every rank: film-by-film evidence, data credits, what we are still missing and how to tell us we got one wrong." };

const CARDS = [
  { href: "/annexure/heroes", title: "Film-by-film evidence", body: "Pick any hero and check our working: his Tolly Index part by part, every film he led, and where each verdict came from." },
  { href: "/annexure/sources", title: "Data credits", body: "Who we borrowed numbers from, the licence on each, and the credit we owe them in return." },
  { href: "/annexure/registry", title: "Hero registry", body: "The full roster: how many lead films count for each hero, and the ones we left out, with the reason." },
  { href: "/annexure/coverage", title: "Data coverage", body: "What we know, and the gaps we are still filling. A missing number never sneaks in as a zero." },
  { href: "/annexure/changelog", title: "What changed", body: "Every update, newest on top: heroes added, data refreshed, the formula tuned, reader corrections accepted." },
  { href: "/annexure/corrections", title: "Suggest a correction", body: "Caught us out? Send it with a source link. An editor reads every one before a single number moves." },
];

export default function AnnexurePage() {
  return (
    <div>
      <PageHead lite kicker="Annexure" title={<>Annexure &amp; sources</>} sub={<>The receipts drawer. If a rank on this site made you angry, the evidence for it is in here, film by film, along with where every number came from and how to tell us we got one wrong.</>} />
      <ul className="ev-cards">
        {CARDS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="card">
              <b>{c.title} →</b>
              <span>{c.body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
