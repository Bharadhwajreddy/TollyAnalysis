import { heroThumb } from "@/components/hero/hero-avatar";
import { heroPhoto } from "@/lib/constants/photos";
import { directorPhoto } from "@/lib/director-photos";
import { getDirectors } from "@/lib/directors";
import { getLedger } from "@/lib/ledger";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { FILM_ALIASES, HERO_ALIASES } from "@/lib/search";

export const dynamic = "force-static";

/** The search index for the command palette (every hero, director and ledger film, with fan nicknames as `a`), fetched on first open. */
export async function GET() {
  const [ledger, directors, heroes] = await Promise.all([getLedger(), getDirectors(), getHeroSummaries()]);
  const h = heroes
    .map((x) => ({ k: "h" as const, s: x.slug, n: x.name, i: heroThumb(heroPhoto(x.slug)), r: x.qualified ? x.rank : null, x: x.qualified ? x.index : null, f: x.films, ind: x.industry, a: HERO_ALIASES[x.slug] }))
    .sort((a, b) => (a.r ?? 999) - (b.r ?? 999) || b.f - a.f);
  const films = [...ledger.films]
    .sort((a, b) => (b.gross ?? 0) - (a.gross ?? 0) || (b.score ?? 0) - (a.score ?? 0))
    .map((f) => ({ k: "f" as const, s: f.slug, n: f.title, y: f.year, o: f.outcome, h: f.heroes.map((x) => x.name).join(", "), a: FILM_ALIASES[f.slug] }));
  const dirs = directors.map((d) => ({ k: "d" as const, s: d.slug, n: d.name, i: directorPhoto(d.slug), c: d.films.length, r: d.hitRate, rk: d.rank, hi: d.hits, j: d.judged }));
  return Response.json({ heroes: h, films, directors: dirs });
}
