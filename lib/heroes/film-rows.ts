import "server-only";
import type { FilmRow } from "@/components/hero/films-card";
import { verdictOf } from "@/components/home2/util";
import type { FilmFacts } from "@/lib/film-facts";
import { mark } from "@/lib/heroes/data";
import type { FilmAtom } from "@/lib/ledger-types";

/** A hero's films as the films table shows them (the hero page and the annexure use the same rows). */
export function heroFilmRows(slug: string, films: FilmAtom[], facts: FilmFacts[], { sources = false } = {}): FilmRow[] {
  return films.map((f, i) => ({
    s: f.slug,
    t: f.title,
    y: f.year,
    o: f.outcome,
    verdict: f.outcome === "recent" ? "Too early" : f.outcome === "unknown" ? "Not reported" : verdictOf(mark(f)),
    gross: f.gross == null ? "—" : facts[i].grossText,
    budget: f.budget == null ? "—" : facts[i].budgetText,
    sc: f.score,
    d: f.director?.name ?? null,
    ds: f.director?.slug ?? null,
    co: f.heroes.filter((h) => h.slug !== slug).map((h) => ({ s: h.slug, n: h.name })),
    ...(sources ? { src: facts[i].source } : {}),
  }));
}
