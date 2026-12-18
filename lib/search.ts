/**
 * Search ranking for the command palette, kept pure so it can be unit tested.
 *
 * Fans type nicknames ("tarak", "bunny", "og"), so heroes and films carry aliases. A result ranks by
 * how well it matches (exact name or alias, then prefix, then word start, then a mid-word substring),
 * and within a tier by popularity, which is the order the index arrives in (heroes by rank, films by
 * gross). Mid-word substrings only count from three letters, so "og" never pulls up "Yogi".
 */

/** Fan nicknames for heroes, keyed by hero slug. Lower case; matched like names. */
export const HERO_ALIASES: Record<string, string[]> = {
  "jr-ntr": ["Tarak", "NTR", "Young Tiger", "Man of Masses", "NTR Jr", "Junior NTR"],
  "allu-arjun": ["Bunny", "Icon Star", "Stylish Star", "AA"],
  "mahesh-babu": ["Prince", "Superstar", "SSMB", "Mahesh anna"],
  prabhas: ["Darling", "Rebel Star", "Young Rebel Star"],
  "ram-charan": ["Charan", "Mega Power Star", "Global Star", "Cherry", "RC"],
  "pawan-kalyan": ["Power Star", "PK", "PSPK", "Pawan"],
  nani: ["Natural Star"],
  chiranjeevi: ["Megastar", "Mega Star", "Chiru", "Boss"],
  "vijay-deverakonda": ["VD", "Rowdy", "Rowdy Star"],
  balakrishna: ["Balayya", "NBK", "Nandamuri Balakrishna"],
  nagarjuna: ["Nag", "King", "Akkineni Nagarjuna"],
  venkatesh: ["Venky", "Victory Venkatesh"],
  "ravi-teja": ["Mass Maharaja", "RT"],
  "naga-chaitanya": ["Chay", "Chaitu"],
  "ram-pothineni": ["Ustaad", "RAPO"],
  "sai-durgha-tej": ["Sai Dharam Tej", "SDT", "Supreme Hero"],
  "varun-tej": ["Mega Prince"],
  "nikhil-siddhartha": ["Nikhil"],
  "vishwak-sen": ["Mass Ka Das"],
  "akhil-akkineni": ["Akhil"],
  "manchu-manoj": ["Manoj"],
  "vishnu-manchu": ["Manchu Vishnu"],
};

/** Short names fans use for films, keyed by film slug. */
export const FILM_ALIASES: Record<string, string[]> = {
  "they-call-him-og-2025": ["OG"],
  "baahubali-the-beginning-2015": ["Baahubali 1", "Bahubali"],
  "baahubali-2-the-conclusion-2017": ["Baahubali 2", "Bahubali 2", "B2"],
  "pushpa-2-the-rule-2024": ["Pushpa 2"],
  "pushpa-the-rise-2021": ["Pushpa 1"],
  "ala-vaikunthapurramuloo-2020": ["AVPL"],
  "sarileru-neekevvaru-2020": ["SLN"],
};

export const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
const squash = (s: string) => s.replace(/[^a-z0-9]/g, "");

export interface Match {
  /** 0 = no match; higher is better. */
  score: number;
  /** The alias that matched, when the name itself did not match as well. */
  alias?: string;
}

/** How well one text (a name or an alias) matches the folded query. */
export function scoreText(text: string, n: string): number {
  const t = fold(text);
  const q = squash(n);
  if (!q) return 0;
  if (squash(t) === q) return 5;
  if (t.startsWith(n) || squash(t).startsWith(q)) return 4;
  if (t.split(/[\s:.,'’-]+/).some((w) => w.startsWith(n) || (q.length > 1 && squash(w).startsWith(q)))) return 3;
  if (q.length >= 3 && squash(t).includes(q)) return 1;
  return 0;
}

/** Best match across a name and its aliases. An alias counts the same as the name. */
export function scoreItem(name: string, aliases: readonly string[] | undefined, query: string): Match {
  const n = fold(query);
  if (!n) return { score: 0 };
  const own = scoreText(name, n);
  let best: Match = { score: own };
  for (const a of aliases ?? []) {
    const s = scoreText(a, n);
    if (s > best.score) best = { score: s, alias: a };
  }
  return best;
}

/** Items that match, best first; ties keep the incoming (popularity) order. */
export function rankMatches<T extends { n: string; a?: readonly string[] }>(list: readonly T[], query: string, max = Infinity): { item: T; score: number; alias?: string }[] {
  if (!fold(query)) return [];
  return list
    .map((item, i) => ({ item, i, ...scoreItem(item.n, item.a, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .map(({ item, score, alias }) => ({ item, score, alias }));
}

/**
 * Filter-as-you-type for a list of heroes (the heroes page box): the name or any fan nickname contains the
 * query, folded the same way ("chiru" finds Chiranjeevi, "bunny" Allu Arjun, "tarak" Jr NTR as well as Taraka Ratna).
 */
export function heroNameMatches(name: string, slug: string, query: string): boolean {
  const q = squash(fold(query));
  if (!q) return true;
  return [name, ...(HERO_ALIASES[slug] ?? [])].some((t) => squash(fold(t)).includes(q));
}
