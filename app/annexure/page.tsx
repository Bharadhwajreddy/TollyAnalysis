import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";

export const metadata: Metadata = { title: "Annexure & Sources" };

const CARDS = [
  { href: "/annexure/heroes", title: "Film-by-film evidence", body: "Pick a hero: his Tolly Index part by part, and every film he led with its result and where we read it." },
  { href: "/annexure/sources", title: "Data credits", body: "Where our numbers come from, the licence behind each source, and what we owe it." },
  { href: "/annexure/registry", title: "Hero registry", body: "Every hero we track, how many lead films count for him, and the credits we left out, with the reason." },
  { href: "/annexure/coverage", title: "Data coverage", body: "What we know and what we are still missing. A missing number is never counted as zero." },
  { href: "/annexure/changelog", title: "What changed", body: "New heroes, data refreshes, changes to how we score and corrections we accepted, newest first." },
  { href: "/annexure/corrections", title: "Suggest a correction", body: "Seen something wrong? Send it with a source. An editor reads every one before anything changes." },
];

export default function AnnexurePage() {
  return (
    <div>
      <PageHead lite kicker="Annexure" title={<>Annexure &amp; sources</>} sub={<>Everything behind the rankings: the evidence for each film, where the numbers come from, and how to tell us when we got one wrong.</>} />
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
