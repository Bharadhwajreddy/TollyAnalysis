/**
 * Sentences the site writes from the numbers: hero, director and film one-liners.
 *
 * Every function picks its template from the data (hit rate, rank, ties, zero and one), never at random, so a page
 * reads the same on every visit and two heroes with different records never get the same sentence. The voice is
 * the one in docs/design/VOICE.md: a fan who knows the trade, fair with the numbers. No claim here goes beyond the
 * figures passed in.
 */
import { plural } from "@/lib/format";

const IN = new Intl.NumberFormat("en-IN");
const n = (x: number) => IN.format(x);
export const ordinal = (x: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = x % 100;
  return `${x}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};
/** "once", "twice", "3 times". */
export const times = (x: number) => (x === 1 ? "once" : x === 2 ? "twice" : `${n(x)} times`);
/** "A", "A and B", "A, B and C". */
export const andList = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

interface Run {
  length: number;
  from?: { title: string } | null;
  to?: { title: string } | null;
}

/** The hero's career line, above his one-bar-per-film strip. */
export function heroCareerLine({ hits, judged, streak }: { hits: number; judged: number; streak: Run }): string {
  let head: string;
  const rate = judged ? hits / judged : 0;
  if (!judged) head = "No box-office verdict has been reported for any of his films yet, so the bars below are still waiting for colour.";
  else if (judged < 3) head = `Only ${plural(judged, "film")} with a verdict so far (${plural(hits, "hit")}), far too early to judge the man.`;
  else if (!hits) head = `None of his ${n(judged)} films with a result has been a hit yet. The fans are still waiting for that one Friday.`;
  else if (rate >= 0.6) head = `${n(hits)} of his ${n(judged)} films with a result were hits. More hits than misses, and not by a little.`;
  else if (rate >= 0.4) head = `${n(hits)} of his ${n(judged)} films with a result were hits, close to a coin toss every Friday.`;
  else if (rate >= 0.2) head = `${plural(hits, "hit")} from ${n(judged)} films with a result, so roughly one release in ${Math.round(judged / hits)} goes his way.`;
  else head = `Only ${n(hits)} of his ${n(judged)} films with a result turned into ${hits === 1 ? "a hit" : "hits"}. Tough record, loyal fans.`;
  const s = streak;
  if (s.length < 2 || !s.from || !s.to) return head;
  const run =
    s.length >= 4
      ? ` His purple patch: ${s.length} hits in a row, ${s.from.title} through ${s.to.title}.`
      : s.length === 3
        ? ` Best run: 3 hits in a row, from ${s.from.title} to ${s.to.title}.`
        : ` Best run: back-to-back hits with ${s.from.title} and ${s.to.title}.`;
  return head + run;
}

interface PartLike {
  label: string;
  rank: number | null;
  of: number;
}

/** Under "What makes his score": his best part, and where he loses ground. */
export function heroStandingLine(parts: PartLike[], others: number): string {
  const rankedParts = parts.filter((p) => p.rank !== null).sort((a, b) => (a.rank as number) - (b.rank as number));
  const head = `Five parts, each out of 100 and graded against the other ${n(others)} ranked heroes.`;
  const best = rankedParts[0];
  if (!best) return head;
  const worst = rankedParts[rankedParts.length - 1];
  const tiedTop = rankedParts.filter((p) => p.rank === best.rank);
  const lbl = (p: PartLike) => p.label.toLowerCase();
  let top: string;
  if (best.rank === 1 && tiedTop.length > 1) top = ` He is No. 1 on ${andList(tiedTop.map(lbl))}. Nobody touches him there.`;
  else if (best.rank === 1) top = ` Nobody beats him on ${lbl(best)}: No. 1 of ${n(best.of)}.`;
  else if ((best.rank as number) <= 5) top = ` ${best.label} is his strong suit, ${ordinal(best.rank as number)} of ${n(best.of)}.`;
  else top = ` His best part is ${lbl(best)}, where he sits ${ordinal(best.rank as number)} of ${n(best.of)}.`;
  const low = worst && worst !== best && worst.rank !== best.rank && (worst.rank as number) > worst.of / 2 ? ` ${worst.label} is where he drops points (${ordinal(worst.rank as number)}).` : "";
  return head + top + low;
}

/** Under "Directors he worked with". Handles a tie at the top and a career of one-offs. */
export function heroDirectorsLine(dirs: { name: string; films: unknown[] }[]): string {
  if (!dirs.length) return "";
  const top = dirs[0].films.length;
  const tied = dirs.filter((d) => d.films.length === top);
  if (dirs.length === 1) return `One director so far: ${dirs[0].name}, ${top === 1 ? "for his only film here" : `all ${n(top)} films`}.`;
  if (top === 1) return `${n(dirs.length)} directors, never the same one twice. He likes to keep it fresh.`;
  if (tied.length === 2) return `${tied[0].name} and ${tied[1].name} have directed him ${times(top)} each, more than anyone. ${n(dirs.length)} directors in all.`;
  if (tied.length > 2) return `${n(tied.length)} directors have worked with him ${times(top)} each, more than anyone else. ${n(dirs.length)} in all.`;
  if (top >= 4) return `${dirs[0].name} has directed him ${times(top)}. Call that a combination. ${n(dirs.length)} directors in all.`;
  return `${dirs[0].name} directed him ${times(top)}, more than anyone. ${n(dirs.length)} directors in all.`;
}

/** Under "Co-stars": who shared the lead with him. */
export function heroCostarsLine(costars: { name: string; films: unknown[] }[]): string {
  if (!costars.length) return "";
  const top = costars[0].films.length;
  const tied = costars.filter((c) => c.films.length === top);
  if (costars.length === 1) return `Only one hero has shared the lead with him: ${costars[0].name}, ${times(top)}.`;
  if (top === 1) return `${n(costars.length)} heroes have shared the lead with him, each just once.`;
  if (tied.length > 1) return `${n(costars.length)} heroes have shared the lead with him; ${andList(tied.map((c) => c.name))} ${times(top)} each.`;
  return `${n(costars.length)} heroes have shared the lead with him, ${costars[0].name} most often (${times(top)}).`;
}

/** The director page's opening line, under his name. */
export function directorBlurb(d: { ranked: boolean; rank: number | null; rankedCount: number; hits: number; judged: number; minJudged: number; films: number; heroes: number; blockbusters: number }): string {
  const body = `${plural(d.films, "Telugu film")} with ${plural(d.heroes, "hero", "heroes")} we track${d.blockbusters ? `, ${plural(d.blockbusters, "blockbuster")} among them` : ""}.`;
  if (!d.ranked || d.rank === null) {
    const need = d.minJudged - d.judged;
    if (!d.judged) return `Not on the table yet: none of his films has a verdict, and a director needs ${n(d.minJudged)}. ${body}`;
    if (need === 1) return `One more verdict and he makes the table: ${n(d.judged)} of the ${n(d.minJudged)} a director needs. ${body}`;
    return `Not on the table yet: ${n(d.judged)} of the ${n(d.minJudged)} verdicts a director needs. ${body}`;
  }
  const rate = d.judged ? d.hits / d.judged : 0;
  const where =
    d.rank === 1
      ? `The No. 1 director on our table, out of ${n(d.rankedCount)}.`
      : d.rank <= 5
        ? `No. ${d.rank} of the ${n(d.rankedCount)} directors we rank, right up with the best.`
        : d.rank > d.rankedCount * 0.75
          ? `No. ${d.rank} of the ${n(d.rankedCount)} directors we rank, down in the lower reaches of the table.`
          : `No. ${d.rank} of the ${n(d.rankedCount)} directors we rank.`;
  const feel = rate >= 0.6 ? " More of his films hit than miss, by a distance." : rate >= 0.4 ? " About half his Fridays go his way." : rate > 0 ? " The hits come, with a fair few misses in between." : "";
  return `${where}${feel} ${body}`;
}

/** The director page's "heroes he works with" intro. */
export function directorHeroesLine(heroes: { n: string; films: unknown[]; hits: number }[]): string {
  if (!heroes.length) return "";
  const top = heroes[0].films.length;
  const tied = heroes.filter((h) => h.films.length === top);
  if (heroes.length === 1) return `Just one hero so far: ${heroes[0].n}, ${plural(top, "film")} together.`;
  if (top === 1) return `${n(heroes.length)} heroes, one film each so far. No regular yet.`;
  if (tied.length > 1) return `${andList(tied.map((h) => h.n))} share the top spot, ${plural(top, "film")} each with him.`;
  const h = heroes[0];
  if (top >= 4) return `${h.n} is his go-to hero: ${plural(top, "film")} together, ${plural(h.hits, "hit")}.`;
  return `Most often with ${h.n}: ${plural(top, "film")}, ${plural(h.hits, "hit")}.`;
}

/** A line under the film's money box, read from gross ÷ budget. Gross is not profit, and it says so where it matters. */
export function moneyLine(mult: number | null): string | null {
  if (mult === null) return null;
  if (mult >= 5) return "Reported gross of five times its budget or more. That is the kind of number fans print on banners.";
  if (mult >= 2) return "Grossed at least twice its budget on paper, past the 2× line we count as a hit.";
  if (mult >= 1) return "The gross covered the budget but stayed under 2×, so on these numbers alone it is not a hit.";
  return "The reported gross fell short of the budget. Satellite, digital and dubbing money isn’t counted here, so this may not be the whole story.";
}

/** "That year" box intro on a film page. */
export function yearLine(title: string, year: number, rank: number | null, of: number, scope: string): string {
  if (!rank) return `The best-loved ${scope} of ${year}, going by film score.`;
  if (rank === 1) return `${title} is the best-loved of the ${n(of)} scored ${scope} of ${year}. Top of its class.`;
  if (rank <= 3) return `${title} is No. ${rank} of ${n(of)} scored ${scope} that year, on the podium.`;
  if (rank <= 10) return `${title} is No. ${rank} of ${n(of)} scored ${scope} that year, inside the top ten.`;
  return `${title} is No. ${rank} of ${n(of)} scored ${scope} that year. Here is who topped it.`;
}
