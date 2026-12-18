import type { Metadata } from "next";
import { JsonLd, listingJsonLd, withSeo } from "@/lib/seo";
import Link from "next/link";
import { Ticket } from "@/components/home2/tickets";
import { DirectorFormula, TollyFormula } from "@/components/methodology/formula";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { date, int } from "@/lib/format";
import type { Outcome } from "@/lib/ledger-types";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { tollyMeta } from "@/lib/tolly/view";
import { andList } from "@/lib/voice";

export const metadata: Metadata = withSeo({ title: "How it works", description: "How the Tolly Index gets cooked. Every ingredient and every quantity, all on the table." }, "/methodology");

/** The five ingredients of the Tolly Index (the quantities are in #formula). */
const INGREDIENTS = [
  { name: "Audience", what: "Did people love his films, and do they still talk about them years later?", te: "Theatre lo whistles kottara, leka interval lone intiki vellipoyara?" },
  { name: "Box office", what: "How often his films hit and how big those hits were.", te: "Collections poster meeda kaadu, trade reports lo chusam." },
  { name: "Recent form", what: "Old glory counts, but this year’s Fridays count more.", te: "Paata hits meeda enni rojulu bathukutham bro?" },
  { name: "Fame", what: "Followers on his own official accounts. Fan pages don’t count.", te: "Fans entha mandi unnaro lekkapettam. Bots ni kaadu." },
  { name: "Career", what: "How long he has lasted and how steady the results are.", te: "Okka cinema wonder aa, leka long run aa?" },
];

/** The rules, in order; "OTHER_INDUSTRIES" is filled in from the data (who has cleared the hand check). */
const RULES = [
  "Only lead roles from 2000 count. Cameos don’t, however loud the theatre got.",
  "A film gets a score only when there’s enough data. Missing data stays missing. We never guess.",
  "Films from the last two years are provisional. Box office and audience are still deciding.",
  "Every hero counts on the films he led that released in Telugu. He gets a rank once 5 of them are fully scored and they make up 90% of his films with a known result.",
  "OTHER_INDUSTRIES",
  "A hit means the trade called it a hit, super hit or blockbuster, or it grossed at least twice its budget.",
];

const MARKS: { o: Outcome; label: string; note: string }[] = [
  { o: "blockbuster", label: "Blockbuster", note: "the darkest green" },
  { o: "hit", label: "Hit", note: "hits and super hits" },
  { o: "average", label: "Average", note: "above or below average too" },
  { o: "flop", label: "Flop", note: "red" },
  { o: "disaster", label: "Disaster", note: "the darkest red" },
  { o: "recent", label: "New", note: "too early to call, hollow" },
  { o: "unknown", label: "Not reported", note: "no result, or straight to OTT" },
];

export default async function MethodologyPage() {
  // Stars from other industries ranked right now (they cleared the hand check), named from the data, never by hand.
  const guests = (await getHeroSummaries()).filter((h) => h.qualified && h.industry !== "telugu").sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)).map((h) => h.name);
  const otherRule = `Stars from other industries play by the same rules, plus a hand check of their Telugu verdicts first.${guests.length ? ` ${andList(guests)} ${guests.length === 1 ? "has" : "have"} cleared it and ${guests.length === 1 ? "is" : "are"} ranked like anyone else. The rest are still in the queue.` : ""}`;
  const showTolly = DATA_MODE === "real" && tollyIndexEnabled();
  return (
    <div className="wrap pg">
      <JsonLd data={listingJsonLd({ path: "/methodology", name: "How it works", description: String(metadata.description), type: "WebPage" })} />
      <PageHead
        kicker={showTolly ? `How it works · data as of ${date(tollyMeta.asOf)}` : "How it works"}
        title="How it works"
        sub="Our own research, our own formula. One number out of 100 for every hero with enough scored films. What goes in and how much, all here."
        aside={
          showTolly ? (
            <>
              <PhStat accent v={int(tollyMeta.films.complete)} l="films scored" />
              <PhStat v={int(tollyMeta.films.provisional)} l="provisional" />
              <PhStat v={tollyMeta.heroes.qualified} l="heroes ranked" />
            </>
          ) : null
        }
      />

      <div className="twocol">
        <Sec id="what" kicker="The research" title="What we did">
          <div className="prose">
            <p>
              We went through thousands of Telugu films like a fan goes through his hero&rsquo;s filmography before a fight. Collections, audience love, how long people kept talking, how many fans follow. Out of all
              that came our own formula, and out of the formula came the <b>Tolly Index</b>.
            </p>
          </div>
        </Sec>
        <Sec id="recipe" kicker="The secret masala" title="Recipe out of the kitchen">
          <blockquote className="quote">Idhe mana app ki secret masala kada bro, idhi cheppesthe inkem undhi! Biryani hotel vaadu recipe bayataki chepthada? Memu kuda anthe.</blockquote>
          <div className="prose">
            <p>
              That was then. You fans kept asking, so the <Link href="#formula">full recipe</Link> is out now, every last gram. <span className="muted">Mee interest ki Johaar.</span>
            </p>
            <p>
              Photo finish? We show one decimal but rank on the full number. So if two heroes both show 71.2, the one a hair ahead takes the higher spot. No sharing the podium. Biryani evaru isthunnaru?
            </p>
          </div>
        </Sec>
      </div>

      <Sec id="ingredients" kicker="Five ingredients" title="What goes into the pot" intro="Each one out of 100, against the other ranked heroes. English for the brain, Telugu for the heart.">
        <ol className="ingr">
          {INGREDIENTS.map((g, i) => (
            <li key={g.name}>
              <span className="no">{String(i + 1).padStart(2, "0")}</span>
              <b>{g.name}</b>
              <span className="what">{g.what}</span>
              <span className="te">{g.te}</span>
            </li>
          ))}
        </ol>
      </Sec>

      <Sec id="formula" kicker="Full recipe" title="The Tolly Index formula" intro={<>Same numbers that rank the heroes, nothing hidden. <span className="muted">Lekkalu anni table meeda.</span></>}>
        <TollyFormula />
      </Sec>

      <Sec id="director-index" kicker="Behind the camera" title="The Director Index" intro={<>Who calls the shots? This decides the directors table. <span className="muted">Captain of the ship ki kuda oka score.</span></>}>
        <DirectorFormula />
      </Sec>

      <div className="twocol">
        <Sec id="marks" kicker="Reading the site" title="Every film is a ticket" intro={<>Every result on the site is a ticket stub, newest on the right. Each stub has a letter too, so it works without colours. <span className="muted">Ticket chusi result cheppeyochu.</span></>}>
          <div className="marks">
            {MARKS.map((m) => (
              <figure key={m.o}>
                <Ticket o={m.o} />
                <figcaption>
                  <b>{m.label}</b>
                  <span>{m.note}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Sec>

        <Sec id="how" kicker="Fair play" title="Rules that keep it fair">
          <ul className="rules">
            {RULES.map((r) => (r === "OTHER_INDUSTRIES" ? otherRule : r)).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div className="prose">
            <p className="muted">These scores are our opinion from our own method. Fight with numbers, and keep it friendly. Rules andariki okkate, mana hero ki kuda.</p>
          </div>
        </Sec>
      </div>

      <Sec id="wrong" kicker="Thappulunte cheppandi" title="Something looks wrong?" intro={<>Tell us with a source. We fix it and every number that depends on it updates. <span className="muted">Thappulunte kshaminchandi, chepthe sarididdukuntaam.</span></>}>
        <div className="btnrow">
          <Link href="/annexure/corrections" className="pbtn pri">
            Suggest a correction
          </Link>
          <Link href="/annexure" className="pbtn">
            Proof, film by film
          </Link>
          <Link href="/annexure/sources" className="pbtn">
            Data credits
          </Link>
          <Link href="/contact" className="pbtn">
            Contact us
          </Link>
        </div>
      </Sec>
    </div>
  );
}
