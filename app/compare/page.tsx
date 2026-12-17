import type { Metadata } from "next";
import { Compare } from "@/components/compare/compare";
import { PageBand } from "@/components/scorecard/page-band";
import { getCompare } from "@/lib/heroes/data";
import { getHomeData } from "@/lib/home/data";
import { cardMetadata, requestOrigin } from "@/lib/og/meta";
import { getHeroSummaries } from "@/lib/ledger-rows";

const DESCRIPTION = "Put your hero next to his rival, or line up four. The Tolly Index part by part, every number, the last five Fridays, careers bar by bar, and the films and directors they share.";

/** A shared compare link unfurls with the head-to-head card of its first two ranked heroes. */
export async function generateMetadata(props: PageProps<"/compare">): Promise<Metadata> {
  const sp = await props.searchParams;
  const raw = typeof sp.heroes === "string" ? sp.heroes : typeof sp.h === "string" ? sp.h : "";
  const home = await getHomeData().catch(() => null);
  if (!home) return { title: "Compare heroes", description: DESCRIPTION };
  const ranked = new Map(home.heroes.map((h) => [h.s, h]));
  const pair = [...new Set(raw.split(",").map((s) => s.trim()))].filter((s) => ranked.has(s)).slice(0, 2);
  const [a, b] = pair.length === 2 ? pair.map((s) => ranked.get(s)!) : home.heroes.slice(0, 2);
  const base: Metadata = { title: "Compare heroes", description: DESCRIPTION };
  if (!a || !b) return base;
  return {
    ...base,
    ...cardMetadata("duel", { a: a.s, b: b.s }, { title: `${a.n} vs ${b.n}: who takes it?`, description: DESCRIPTION, alt: `${a.n} against ${b.n}, head to head on the Tolly Index`, origin: await requestOrigin() }),
  };
}

export default async function ComparePage(props: PageProps<"/compare">) {
  const sp = await props.searchParams;
  const raw = typeof sp.heroes === "string" ? sp.heroes : typeof sp.h === "string" ? sp.h : "";
  const summaries = await getHeroSummaries();
  const known = new Set(summaries.map((h) => h.slug));
  const asked = [...new Set(raw.split(",").map((s) => s.trim()))].filter((s) => known.has(s)).slice(0, 4);
  // Default: the Tolly Index No. 1 and No. 2.
  const top = summaries
    .filter((h) => h.qualified && h.rank !== null)
    .sort((a, b) => (a.rank as number) - (b.rank as number) || a.name.localeCompare(b.name))
    .slice(0, 3)
    .map((h) => h.slug);
  // One hero asked for: pair him with the best-ranked other hero.
  if (asked.length === 1) asked.push(top.find((s) => s !== asked[0]) as string);
  const slugs = asked.length ? asked : top.slice(0, 2);
  const { pick, heroes } = await getCompare(slugs);

  return (
    <div className="wrap pg cmp2">
      <PageBand
        kicker="Compare heroes"
        title={
          <>
            Line them <em>up</em>
          </>
        }
      >
        <p>The fan-club argument, minus the shouting. Pick two, three or four heroes and see where they really differ: the parts of the score, every number, how their last five went and how their careers ran, film by film.</p>
      </PageBand>
      <Compare pick={pick} heroes={heroes} slugs={heroes.map((h) => h.s)} />
    </div>
  );
}
