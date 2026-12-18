import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmsCard } from "@/components/hero/films-card";
import { PageHead } from "@/components/scorecard/page-head";
import { PartsList } from "@/components/tolly/parts-list";
import { heroParts, type GroupKey } from "@/components/tolly/tolly-parts";
import { compactCount, formatDay } from "@/lib/data/real/hero-facts";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { getFilmFacts } from "@/lib/film-facts";
import { plural } from "@/lib/format";
import { groupOf, plainReason } from "@/lib/heroes/data";
import { heroFilmRows } from "@/lib/heroes/film-rows";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getPerson } from "@/lib/repositories";
import { NOT_INDEXED, withSeo } from "@/lib/seo";
import { getTollyHero, getTollyRanking, tollyMeta, type TollyHeroView } from "@/lib/tolly/view";

const real = () => DATA_MODE === "real" && tollyIndexEnabled();

export async function generateMetadata(props: PageProps<"/annexure/heroes/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPerson(slug);
  return p
    ? withSeo({ title: `${p.displayName} · Proof, film by film`, description: `${p.displayName}’s Tolly Index taken apart. Every part and every film behind it, verdict by verdict.` }, `/annexure/heroes/${slug}`)
    : { title: "Hero not found", robots: NOT_INDEXED };
}

/** Every hero with a film gets his evidence page built ahead of time. */
export async function generateStaticParams() {
  return (await getHeroSummaries()).filter((h) => h.films > 0).map((h) => ({ slug: h.slug }));
}

/** What each part was worked out from, in plain numbers (never a weight). */
function basisOf(t: TollyHeroView): Partial<Record<GroupKey, string>> {
  const c = t.career;
  if (!c) return {};
  return {
    audience: `${t.complete} of his ${plural(c.leadFilms, "film")} with a full film score`,
    boxoffice: `${c.judged} of ${plural(c.leadFilms, "film")} with a reported result, ${c.grossFilms} with a reported gross`,
    recent: c.recentJudged ? `his latest ${plural(c.recentJudged, "film")}` : "no recent results yet",
    fame: t.followers ? `his official accounts, counted ${formatDay(t.followers.asOf)}` : t.followersPending ? "a follower count we are still checking" : "no official account",
    career: `${plural(c.leadFilms, "film")} as lead${c.yearsActive !== null ? ` over ${c.yearsActive} years` : ""}`,
  };
}

export default async function HeroEvidencePage(props: PageProps<"/annexure/heroes/[slug]">) {
  const { slug } = await props.params;
  const person = await getPerson(slug);
  if (!person) notFound();
  const [summaries, ledger] = await Promise.all([getHeroSummaries(), getLedger()]);
  const me = summaries.find((s) => s.slug === slug);
  const films = ledger.byHero.get(slug) ?? [];
  const facts = await Promise.all(films.map((f) => getFilmFacts(f)));
  const ranked = real() ? getTollyRanking().ranked : [];
  const tolly = real() ? getTollyHero(slug) : null;
  const isRanked = !!me && real() && groupOf(me) === "ranked" && tolly?.rank != null && tolly.index != null;
  const parts = isRanked && tolly ? heroParts(tolly, ranked, compactCount) : [];
  const name = person.displayName;
  const sourced = facts.filter((f) => f.source).length;

  return (
    <div>
      <PageHead
        lite
        crumb={{ href: "/annexure/heroes", label: "Film-by-film evidence" }}
        kicker="Annexure · film-by-film evidence"
        title={name}
        sub={
          <>
            The working behind {name}&rsquo;s page: his Tolly Index part by part, and every film he led with the place its verdict comes from.{" "}
            <Link href={`/hero/${slug}`}>Back to his page →</Link>
          </>
        }
      />

      {parts.length > 0 && tolly ? (
        <section className="card sec" aria-labelledby="ev-parts" style={{ marginTop: 14 }}>
          <div className="sec-head">
            <div>
              <span className="kicker">
                Tolly Index · {tolly.index!.toFixed(1)} · No. {tolly.rank} of {ranked.length}
              </span>
              <h2 id="ev-parts" className="disp">
                The five parts
              </h2>
              <p>The same figures as on his page, this time with what each one was worked out from. Every part is out of 100, graded against the other ranked heroes.</p>
            </div>
            <Link className="cmp" href="/methodology">
              How it works →
            </Link>
          </div>
          <PartsList parts={parts} basis={basisOf(tolly)} />
          <p className="ev-foot">Tolly Index {tollyMeta.version.replace(/^tolly-/, "")} · figures as of {formatDay(tollyMeta.asOf)}</p>
        </section>
      ) : me ? (
        <section className="card sec" aria-labelledby="ev-why" style={{ marginTop: 14 }}>
          <div className="sec-head">
            <div>
              <span className="kicker">The Tolly Index</span>
              <h2 id="ev-why" className="disp">
                Not ranked yet
              </h2>
              <p>{plainReason(me)}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="card sec" aria-labelledby="ev-films">
        <div className="sec-head">
          <div>
            <span className="kicker">Film by film</span>
            <h2 id="ev-films" className="disp">
              Every film and its source
            </h2>
            <p>
              {films.length
                ? `${plural(films.length, "film")} as lead since 2000. ${sourced === films.length ? (films.length === 1 ? "Its verdict links" : "Every verdict links") : `${sourced} of the verdicts link`} to the page we read ${sourced === 1 ? "it" : "them"} on.`
                : "No film with him as the lead since 2000 in our list yet."}
            </p>
          </div>
        </div>
        {films.length ? <FilmsCard rows={heroFilmRows(slug, films, facts, { sources: true })} name={name} evidence /> : null}
      </section>
      <p className="ev-foot">
        Think we got one wrong? <Link href={`/annexure/corrections?hero=${encodeURIComponent(name)}`}>Suggest a correction</Link>.
      </p>
    </div>
  );
}
