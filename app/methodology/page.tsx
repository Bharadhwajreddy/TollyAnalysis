import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "@/components/home2/tickets";
import { PageHead, PhStat, Sec } from "@/components/scorecard/page-head";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { date, int } from "@/lib/format";
import type { Outcome } from "@/lib/ledger-types";
import { tollyMeta } from "@/lib/tolly/view";

export const metadata: Metadata = { title: "How it works", description: "How the Tolly Index is made: our own research, our own formula." };

/** The ingredients of the Tolly Index, without the quantities. */
const INGREDIENTS = [
  { name: "Audience", what: "How much people love his films, how many watched them, and how long they keep talking about them.", te: "Theatre lo whistles kottara, leka interval lone intiki vellipoyara?" },
  { name: "Box office", what: "How often his films hit, how big the hits were, and how much they collected.", te: "Collections poster meeda kaadu, trade reports lo chusam." },
  { name: "Recent form", what: "How his latest films did. Old glory counts, but today counts more.", te: "Paata hits meeda enni rojulu bathukutham bro?" },
  { name: "Fame", what: "How many fans follow him on his official accounts.", te: "Fans entha mandi unnaro lekkapettam. Bots ni kaadu." },
  { name: "Career", what: "How steady, long and busy his career has been.", te: "Okka cinema wonder aa, leka long run aa?" },
];

const RULES = [
  "Only lead roles count, from 2000 onwards. Cameos and special appearances don't.",
  "A film is scored only when we have enough data on it. Missing data is shown as missing, never guessed.",
  "Films from the last two years are marked provisional: the box office and the audience are still deciding.",
  "Heroes from other industries count only for their films released in Telugu, and sit outside the Telugu index.",
  "A hit is a hit, super hit or blockbuster, as reported by the trade, or a gross of at least twice the budget.",
];

const MARKS: { o: Outcome; label: string; note: string }[] = [
  { o: "blockbuster", label: "Blockbuster", note: "the darkest green" },
  { o: "hit", label: "Hit", note: "hits and super hits" },
  { o: "average", label: "Average", note: "above or below average too" },
  { o: "flop", label: "Flop", note: "red" },
  { o: "disaster", label: "Disaster", note: "the darkest red" },
  { o: "recent", label: "New", note: "too early to call: hollow" },
  { o: "unknown", label: "Not reported", note: "no result, or straight to OTT" },
];

export default function MethodologyPage() {
  const showTolly = DATA_MODE === "real" && tollyIndexEnabled();
  return (
    <div className="wrap pg">
      <PageHead
        kicker={showTolly ? `How it works · data as of ${date(tollyMeta.asOf)}` : "How it works"}
        title="How it works"
        sub="Our own research, our own formula, our own Tolly Index: one number out of 100 for every Telugu hero."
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
              We researched thousands of Telugu films: how they did at the box office, how much audiences loved them, how long people kept talking about them, and how many fans follow each hero. From that we made our
              own formula, and from it the <b>Tolly Index</b>.
            </p>
          </div>
        </Sec>
        <Sec id="recipe" kicker="The secret masala" title="The recipe stays in the kitchen">
          <blockquote className="quote">Idhe mana app ki secret masala kada bro, idhi cheppesthe inkem undhi! Biryani hotel vaadu recipe bayataki chepthada? Memu kuda anthe.</blockquote>
          <div className="prose">
            <p>
              We tell you every ingredient and show you every film behind every score. The exact quantities stay ours. <span className="muted">Mee interest ki Johaar.</span>
            </p>
          </div>
        </Sec>
      </div>

      <Sec id="ingredients" kicker="Five ingredients" title="What goes into the pot" intro="Each is scored 0 to 100 against the other ranked heroes.">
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

      <div className="twocol">
        <Sec id="marks" kicker="Reading the site" title="Every film is a ticket" intro="Wherever a film appears, its result is a ticket stub in one colour scale, newest on the right. The letter says it too, so the tickets read without colour.">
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
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div className="prose">
            <p className="muted">Scores are our opinion from our own method, not facts about anyone.</p>
          </div>
        </Sec>
      </div>

      <Sec id="wrong" kicker="Thappulunte cheppandi" title="Something looks wrong?" intro={<>Tell us. We fix it and the numbers update. <span className="muted">Thappulunte kshaminchandi, chepthe sarididdukuntaam.</span></>}>
        <div className="btnrow">
          <Link href="/annexure/corrections" className="pbtn pri">
            Suggest a correction
          </Link>
          <Link href="/annexure" className="pbtn">
            Film-by-film evidence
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
