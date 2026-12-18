import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { PageHead } from "@/components/scorecard/page-head";

export const metadata: Metadata = withSeo({ title: "Annexure & Sources", description: "The receipts behind every rank. Film-by-film proof, data credits, and where to shout if we got one wrong." }, "/annexure");

const CARDS = [
  { href: "/annexure/heroes", title: "Proof, film by film", body: "Pick your hero and check our working. Every film he led and where each verdict came from." },
  { href: "/annexure/sources", title: "Data credits", body: "Who we borrowed numbers from, and the credit we owe them." },
  { href: "/annexure/registry", title: "Hero registry", body: "Every hero, his lead films, and the ones we left out with the reason." },
  { href: "/annexure/coverage", title: "Data coverage", body: "What we know and the gaps we are still filling. A missing number never sneaks in as a zero." },
  { href: "/annexure/changelog", title: "What changed", body: "Every update, newest on top." },
  { href: "/annexure/corrections", title: "Suggest a correction", body: "Caught us out? Send it with a source link. An editor reads every single one." },
];

export default function AnnexurePage() {
  return (
    <div>
      <PageHead lite kicker="Annexure" title={<>Annexure &amp; sources</>} sub={<>The receipts drawer. Rank made you angry? The proof is in here, film by film.</>} />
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
