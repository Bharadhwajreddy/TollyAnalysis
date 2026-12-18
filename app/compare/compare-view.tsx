import type { Metadata } from "next";
import { Compare } from "@/components/compare/compare";
import { PageBand } from "@/components/scorecard/page-band";
import { getCompare } from "@/lib/heroes/data";
import { getHomeData } from "@/lib/home/data";
import { cardMetadata } from "@/lib/og/meta";
import { withSeo } from "@/lib/seo";
import { getHeroSummaries } from "@/lib/ledger-rows";

const DESCRIPTION = "Your hero vs his rival, or line up four. Settle the fan war with numbers.";

/** The heroes a compare link asks for (?heroes=a,b or ?h=a,b). */
export const askedRaw = (sp: Record<string, string | string[] | undefined>) => (typeof sp.heroes === "string" ? sp.heroes : typeof sp.h === "string" ? sp.h : "");

/**
 * A shared compare link unfurls with the head-to-head card of its first two ranked heroes. Plain /compare is
 * prerendered (`origin` unset: card links on the site URL); a shared pair is rewritten to ./v (next.config.ts).
 */
export async function compareMetadata(raw: string, origin?: string): Promise<Metadata> {
  const home = await getHomeData().catch(() => null);
  // A plain /compare is the canonical page. A shared pair (?heroes=a,b) keeps its own URL, so chat apps unfurl its own card.
  if (!home) return withSeo({ title: "Compare heroes", description: DESCRIPTION }, "/compare");
  const ranked = new Map(home.heroes.map((h) => [h.s, h]));
  const pair = [...new Set(raw.split(",").map((s) => s.trim()))].filter((s) => ranked.has(s)).slice(0, 2);
  const [a, b] = pair.length === 2 ? pair.map((s) => ranked.get(s)!) : home.heroes.slice(0, 2);
  const base: Metadata = { title: "Compare heroes", description: DESCRIPTION };
  if (!a || !b) return withSeo(base, "/compare");
  const meta: Metadata = {
    ...base,
    ...cardMetadata("duel", { a: a.s, b: b.s }, { title: `${a.n} vs ${b.n}. Who takes it?`, description: DESCRIPTION, alt: `${a.n} against ${b.n}, head to head on the Tolly Index`, origin }),
  };
  return raw ? meta : withSeo(meta, "/compare");
}

/** The compare page for the heroes asked for ("" for the default pair). */
export async function CompareView({ raw }: { raw: string }) {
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
        <p>The fan-club fight, minus the shouting. Who wins, mama?</p>
      </PageBand>
      <Compare pick={pick} heroes={heroes} slugs={heroes.map((h) => h.s)} />
    </div>
  );
}
