/** "8 films, 6 hits" — how a director and hero pairing reads in tooltips, labels and copy (client-safe). */
const plural = (n: number, w: string) => `${n} ${n === 1 ? w : `${w}s`}`;

export const pairLine = (c: { n: number; hits: number; judged: number }) =>
  `${plural(c.n, "film")}, ${c.judged ? plural(c.hits, "hit") : "no result yet"}${c.judged && c.judged < c.n ? ` from ${c.judged} with a result` : ""}`;
