/* eslint-disable @next/next/no-img-element -- local portraits */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";
import { Clamp } from "@/components/hero/clamp";
import { FilmsCard, type FilmRow } from "@/components/hero/films-card";
import { Face } from "@/components/home2/leaderboard";
import { Tickets, TicketKey } from "@/components/home2/tickets";
import { initials, inr, pct, verdictOf } from "@/components/home2/util";
import { Grow } from "@/components/scorecard/grow";
import { Innings } from "@/components/scorecard/innings";
import { CountUp } from "@/components/ui/count-up";
import { groupFact, groupValue, kpiFact } from "@/components/tolly/tolly-parts";
import { HERO_PHOTOS, heroPhoto } from "@/lib/constants/photos";
import { compactCount, formatDay, heroFacts, latestFollowers, yearsBetween, type FollowerCount } from "@/lib/data/real/hero-facts";
import { socialHandles } from "@/lib/data/real/load";
import { REPORTED_INSTAGRAM } from "@/lib/data/real/reported-social";
import { directorPhoto } from "@/lib/director-photos";
import { DATA_MODE } from "@/lib/env";
import { tollyIndexEnabled } from "@/lib/features";
import { getFilmFacts } from "@/lib/film-facts";
import { date } from "@/lib/format";
import { INDUSTRY, groupOf, mark, plainReason, statsOf } from "@/lib/heroes/data";
import { PARTS } from "@/lib/heroes/types";
import { getLedger, isHit, isJudged, longestStreak, type FilmAtom } from "@/lib/ledger";
import { getHeroSummaries, nextFilm } from "@/lib/ledger-rows";
import { getPerson } from "@/lib/repositories";
import { HERO_FACTORS } from "@/lib/tolly";
import { getTollyHero, getTollyRanking, tollyMeta } from "@/lib/tolly/view";
import type { PartKey } from "@/lib/home/types";

const real = () => DATA_MODE === "real" && tollyIndexEnabled();

export async function generateStaticParams() {
  return (await getHeroSummaries()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/hero/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getPerson(slug);
  if (!p) return { title: "Hero not found" };
  const t = real() ? getTollyHero(slug) : null;
  const films = (await getLedger()).byHero.get(slug) ?? [];
  const title = t?.index != null && t.rank ? `${p.displayName} — Tolly Index ${t.index.toFixed(1)} (#${t.rank})` : p.displayName;
  const first = films[0]?.year;
  return {
    title: { absolute: `${title} · Tollywood Analysis` },
    description: `${p.displayName}: all ${films.length} films as lead${first ? ` since ${first}` : ""}, film by film, with results, reported grosses and where he stands among Telugu heroes.`,
  };
}

const QUESTION: Record<PartKey, string> = {
  audience: "Do people love his films, and keep coming back to them?",
  boxoffice: "How often do his films hit, and how big?",
  recent: "How have his latest films done?",
  fame: "How many fans follow him?",
  career: "How long, steady and busy is his career?",
};

/** Why a part ranks fewer heroes than the whole table: what those heroes are missing. */
const MISSING: Record<PartKey, string> = {
  audience: "audience data yet",
  boxoffice: "reported grosses yet",
  recent: "recent results yet",
  fame: "follower data",
  career: "career data yet",
};

const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

interface Partner {
  key: string;
  slug: string | null;
  name: string;
  films: FilmAtom[];
}

export default async function HeroPage(props: PageProps<"/hero/[slug]">) {
  const { slug } = await props.params;
  const person = await getPerson(slug);
  if (!person) notFound();
  const [summaries, ledger, upcoming] = await Promise.all([getHeroSummaries(), getLedger(), nextFilm(slug)]);
  const me = summaries.find((s) => s.slug === slug);
  if (!me) notFound();
  const films = ledger.byHero.get(slug) ?? [];
  const facts = await Promise.all(films.map((f) => getFilmFacts(f)));
  const ranked = real() ? getTollyRanking().ranked : [];
  const tolly = real() ? getTollyHero(slug) : null;
  const group = real() ? groupOf(me) : "unranked";
  const isRanked = group === "ranked" && tolly?.rank != null && tolly.index != null;
  const st = statsOf(me, films);
  const name = person.displayName;
  const photo = heroPhoto(slug);
  const bySum = new Map(summaries.map((s) => [s.slug, s]));

  const at = isRanked ? ranked.findIndex((h) => h.slug === slug) : -1;
  const near = (i: number) => (i >= 0 && i < ranked.length ? ranked[i] : null);
  const prev = at >= 0 ? near(at - 1) : null;
  const next = at >= 0 ? near(at + 1) : null;
  const streak = longestStreak(films);

  /* What makes his score: the five parts, where he sits on each, and the plain numbers behind them. */
  const parts =
    isRanked && tolly?.factors
      ? PARTS.map(([k, label]) => {
          const v = groupValue(tolly, k).value;
          const field = ranked.map((h) => groupValue(h, k).value).filter((x): x is number => x !== null);
          const lines = [groupFact(tolly, k, compactCount), ...HERO_FACTORS.filter((f) => f.group === k && !["hits", "films", "years"].includes(f.key)).map((f) => kpiFact(tolly, f.key, compactCount))].filter((x): x is string => !!x);
          const seen = new Set<string>();
          const uniq = lines.flatMap((l) => l.split(" · ")).filter((l) => !seen.has(l) && !!seen.add(l));
          return { k, label, v, rank: v === null ? null : 1 + field.filter((x) => x > v).length, of: field.length, missing: ranked.length - field.length, facts: uniq.slice(0, 4) };
        })
      : [];
  const sortedParts = parts.filter((p) => p.rank !== null).sort((a, b) => (a.rank as number) - (b.rank as number));
  const best = sortedParts[0];

  /* Films, newest first in the table. */
  const rows: FilmRow[] = films.map((f, i) => ({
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
  }));

  /* Directors and co-stars. */
  const dirMap = new Map<string, Partner>();
  for (const f of films) {
    if (!f.director) continue;
    const k = f.director.slug ?? f.director.name;
    const e = dirMap.get(k) ?? { key: k, slug: f.director.slug, name: f.director.name, films: [] };
    e.films.push(f);
    dirMap.set(k, e);
  }
  const hitsOf = (fs: FilmAtom[]) => fs.filter(isHit).length;
  const directors = [...dirMap.values()].sort((a, b) => b.films.length - a.films.length || hitsOf(b.films) - hitsOf(a.films) || a.films[0].year - b.films[0].year);
  const coMap = new Map<string, Partner>();
  for (const f of films)
    for (const h of f.heroes) {
      if (h.slug === slug) continue;
      const e = coMap.get(h.slug) ?? { key: h.slug, slug: h.slug, name: h.name, films: [] };
      e.films.push(f);
      coMap.set(h.slug, e);
    }
  const costars = [...coMap.values()].sort((a, b) => b.films.length - a.films.length || a.name.localeCompare(b.name));

  /* Compare with: the heroes either side of him in the ranking, or the top of it, plus his most frequent ranked co-star. */
  const cmpSlugs = new Set<string>();
  if (at >= 0) [at - 1, at + 1, at - 2, at + 2].map(near).forEach((h) => h && cmpSlugs.add(h.slug));
  else ranked.slice(0, 2).forEach((h) => cmpSlugs.add(h.slug));
  const coRanked = costars.find((c) => c.slug && bySum.get(c.slug)?.qualified);
  if (coRanked?.slug) cmpSlugs.add(coRanked.slug);
  const compare = [...cmpSlugs]
    .filter((s) => s !== slug)
    .slice(0, 4)
    .map((s) => {
      const t = getTollyHero(s);
      const sum = bySum.get(s);
      return { s, n: sum?.name ?? s, img: sum?.img ?? null, rank: t?.rank ?? null, idx: t?.index ?? null, co: coRanked?.slug === s ? coRanked.films.length : 0 };
    });

  const about = aboutRows(slug, person.wikiArticle ?? null);
  const ind = INDUSTRY[me.industry] ?? "Indian";
  const reason = isRanked ? null : plainReason(me);
  const firstHit = films.find(isHit);

  return (
    <ViewTransition key={slug} enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }} exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }} default="none">
      <div className="wrap pg hero2">
        <header className="hband">
          <nav className="hb-nav" aria-label="Heroes by rank">
            <Link href="/heroes" transitionTypes={["nav-back"]}>
              ← Full leaderboard
            </Link>
            <span className="hb-pn">
              {prev && (
                <Link href={`/hero/${prev.slug}`} transitionTypes={["nav-back"]} aria-label={`Previous by rank: ${prev.name}, number ${prev.rank}`}>
                  ‹ <span className="pn-n">#{prev.rank} </span>
                  <span className="pn-name">{prev.name}</span>
                </Link>
              )}
              {next && (
                <Link href={`/hero/${next.slug}`} transitionTypes={["nav-forward"]} aria-label={`Next by rank: ${next.name}, number ${next.rank}`}>
                  <span className="pn-n">#{next.rank} </span>
                  <span className="pn-name">{next.name}</span> ›
                </Link>
              )}
            </span>
          </nav>
          <div className="hb-main">
            <ViewTransition name={`face-${slug}`} share="morph" default="none">
              {/* Inside <picture> React does not turn the portrait into a preload hint. That hint rides along with every
                  prefetch of this page (compare, directors, the prev/next links) and fires "preloaded but not used"
                  warnings there. The image is still eager and in the HTML, so the browser finds it first. */}
              {photo ? (
                <picture className="hb-pic">
                  <img className="hb-photo" src={photo} alt={`${name}`} width={120} height={120} decoding="async" />
                </picture>
              ) : (
                <span className="hb-photo mono">{initials(name)}</span>
              )}
            </ViewTransition>
            <div className="hb-name">
              <span className="kicker">{ind} hero{group === "outside" ? " · films in Telugu" : ""}</span>
              <h1 className="disp">{name}</h1>
              <p>
                Lead since {st.debut ?? "—"} · {st.films} film{st.films === 1 ? "" : "s"}
                {upcoming ? ` · next: ${upcoming.title}` : ""}
              </p>
            </div>
            {isRanked ? (
              <div className="hb-score">
                <strong>
                  <CountUp value={tolly!.index!.toFixed(1)} />
                </strong>
                <span>
                  No. {tolly!.rank} of {ranked.length} · Tolly Index
                </span>
              </div>
            ) : (
              <div className="hb-score out">
                <b>{group === "outside" ? "Outside the Telugu ranking" : "Not ranked yet"}</b>
                <span>{reason}</span>
              </div>
            )}
          </div>
        </header>

        <section className="card hstats" aria-label={`${name} in numbers`}>
          <Stat k="Films" v={String(st.films)} sub={`as lead since ${st.debut ?? "—"}`} />
          <Stat k="Hits" v={String(st.hits)} sub={`${st.bb} blockbuster${st.bb === 1 ? "" : "s"}`} />
          <Stat k="Flops" v={String(st.flops)} sub="flops and disasters" />
          <Stat k="Hit %" v={st.judged ? pct(st.hits / st.judged) : "—"} sub={st.judged ? `of ${st.judged} with a result` : "no results yet"} />
          <Stat k="Best run" v={String(streak.length)} sub={streak.length === 1 ? "hit in a row" : "hits in a row"} />
          <Stat k="Biggest film" v={st.biggest ? inr(st.biggest.g) : "—"} small>
            {st.biggest?.s ? <Link href={`/film/${st.biggest.s}`}>{st.biggest.t}</Link> : (st.biggest?.t ?? "no figures")}
          </Stat>
          <Stat k="Box office" v={st.grossN ? inr(st.gross) : "—"} sub={st.grossN ? `from ${st.grossN} film${st.grossN === 1 ? "" : "s"}` : "no figures"} small />
          <div className="stat l5">
            <span className="k">Last 5</span>
            <Tickets list={st.last5} label="Last 5 films" />
            <span className="sub">newest on the right</span>
          </div>
        </section>

        <Grow as="section" className="card sec" id="career" aria-labelledby="career-h">
          <div className="sec-head">
            <div>
              <span className="kicker">Film by film</span>
              <h2 id="career-h" className="disp">
                The career
              </h2>
              <p>
                {st.judged
                  ? `${st.hits} of his ${st.judged} films with a result were hits${streak.length >= 2 && streak.from && streak.to ? `, and his best run was ${streak.length} in a row, from ${streak.from.title} to ${streak.to.title}` : ""}.`
                  : "No box-office results reported for his films yet."}{" "}
                One bar per film, oldest on the left. Tap or click a bar for the film.
              </p>
            </div>
          </div>
          <div className="cbody">
            <Innings films={st.career} name={name} className="tall" />
          </div>
          {(firstHit || upcoming) && (
            <p className="cnote">
              {firstHit && (
                <>
                  First hit: <Link href={`/film/${firstHit.slug}`}>{firstHit.title}</Link> ({firstHit.year}){firstHit === films[0] ? ", his debut" : `, film ${films.indexOf(firstHit) + 1}`}.{" "}
                </>
              )}
              {upcoming && (
                <>
                  Coming next: <b>{upcoming.title}</b> ({upcoming.year}).
                </>
              )}
            </p>
          )}
          <TicketKey />
        </Grow>

        {parts.length > 0 && (
          <Grow as="section" className="card sec" id="standing" aria-labelledby="standing-h">
            <div className="sec-head">
              <div>
                <span className="kicker">Tolly Index · {tolly!.index!.toFixed(1)}</span>
                <h2 id="standing-h" className="disp">
                  What makes his score
                </h2>
                <p>
                  Five parts, each out of 100 and measured against the other {ranked.length - 1} ranked heroes.
                  {best ? ` His strongest is ${best.label.toLowerCase()}, ${best.rank === 1 ? "the best of anyone" : `${ord(best.rank as number)} of ${best.of}`}.` : ""}
                </p>
              </div>
              <Link className="cmp" href="/methodology">
                How it works →
              </Link>
            </div>
            <ul className="pparts">
              {parts.map((p) => (
                <li key={p.k}>
                  <div className="pp-top">
                    <span className="pp-l">
                      <b>{p.label}</b>
                      <small>{QUESTION[p.k]}</small>
                    </span>
                    <span className="pp-v">
                      <strong>{p.v == null ? "—" : Math.round(p.v)}</strong>
                      {p.rank && (
                        <small>
                          {ord(p.rank)} of {p.of}
                        </small>
                      )}
                      {p.rank && p.missing > 0 ? (
                        <small className="pp-why">
                          {p.missing} {p.missing === 1 ? "hero has" : "heroes have"} no {MISSING[p.k]}
                        </small>
                      ) : null}
                    </span>
                  </div>
                  <span className="track pp-t">
                    <i style={{ "--w": `${p.v ?? 0}%` } as React.CSSProperties} />
                  </span>
                  {p.facts.length > 0 && (
                    <p className="pp-f">
                      {p.facts.map((f) => (
                        <span key={f}>{f}</span>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Grow>
        )}

        {!isRanked && (
          <section className="card sec why2" aria-labelledby="why-h">
            <div className="sec-head">
              <div>
                <span className="kicker">The Tolly Index</span>
                <h2 id="why-h" className="disp">
                  Why he has no rank
                </h2>
                <p>{reason} Everything else on this page counts his films the same way as for any ranked hero.</p>
              </div>
              <Link className="cmp" href={group === "outside" ? "/heroes#outside" : "/heroes#not-ranked"}>
                {group === "outside" ? "Other stars outside it →" : "Others not ranked yet →"}
              </Link>
            </div>
          </section>
        )}

        <section className="card sec" id="films" aria-labelledby="films-h">
          <div className="sec-head">
            <div>
              <span className="kicker">Filmography</span>
              <h2 id="films-h" className="disp">
                Every film
              </h2>
              <p>Newest first. Grosses are reported worldwide figures, not audited. Film score is our 0 to 100 score from how audiences took the film.</p>
            </div>
          </div>
          <FilmsCard rows={rows} name={name} />
        </section>

        {directors.length > 0 && (
          <section className="card sec" id="directors" aria-labelledby="dirs-h">
            <div className="sec-head">
              <div>
                <span className="kicker">Behind the camera</span>
                <h2 id="dirs-h" className="disp">
                  Directors he worked with
                </h2>
                <p>
                  {directors[0].films.length >= 2
                    ? `${directors[0].name} directed him ${times(directors[0].films.length)}, more than anyone. ${directors.length} directors in all.`
                    : `${directors.length} directors, never the same one twice.`}
                </p>
              </div>
            </div>
            <Clamp n={8} className="plist" label="directors" id="dir-list">
              {directors.map((d) => (
                <PartnerItem key={d.key} p={d} img={d.slug ? directorPhoto(d.slug) : null} href={d.slug ? `/director/${d.slug}` : null} square />
              ))}
            </Clamp>
          </section>
        )}

        <div className="duo">
          {costars.length > 0 && (
            <section className="card sec" id="costars" aria-labelledby="co-h">
              <div className="sec-head">
                <div>
                  <span className="kicker">Shared the poster</span>
                  <h2 id="co-h" className="disp">
                    Co-stars
                  </h2>
                  <p>Heroes who led a film with him.</p>
                </div>
              </div>
              <Clamp n={5} className="plist one" label="co-stars" id="co-list">
                {costars.map((c) => (
                  <PartnerItem key={c.key} p={c} img={c.slug ? (bySum.get(c.slug)?.img ?? null) : null} href={`/hero/${c.slug}`} />
                ))}
              </Clamp>
            </section>
          )}
          {compare.length > 0 && (
            <section className="card sec" id="compare-with" aria-labelledby="cw-h">
              <div className="sec-head">
                <div>
                  <span className="kicker">Head to head</span>
                  <h2 id="cw-h" className="disp">
                    Compare with
                  </h2>
                  <p>
                    {isRanked ? "The heroes either side of him in the ranking" : "The top two of the ranking"}
                    {coRanked ? ", and the co-star he shares most films with." : "."}
                  </p>
                </div>
              </div>
              <ul className="cwith">
                {compare.map((c) => (
                  <li key={c.s}>
                    <Link href={`/compare?heroes=${slug},${c.s}`}>
                      <Face h={c} />
                      <span className="cw-n">
                        <b>
                          {name} <span className="vs">vs</span> {c.n}
                        </b>
                        <small>{c.co ? `${c.co} film${c.co === 1 ? "" : "s"} together` : c.rank ? `No. ${c.rank} · ${c.idx?.toFixed(1)}` : "not ranked"}</small>
                      </span>
                      <span className="go" aria-hidden>
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {about.length > 0 && (
          <section className="card sec" id="about" aria-labelledby="about-h">
            <div className="sec-head">
              <div>
                <span className="kicker">Off screen</span>
                <h2 id="about-h" className="disp">
                  About {name}
                </h2>
                <p>Background from public profiles. None of it counts towards any score.</p>
              </div>
            </div>
            <dl className="about2">
              {about.map((r) => (
                <div key={r.k}>
                  <dt>{r.k}</dt>
                  <dd>{r.v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <p className="fine2">
          Film data updated {date(tollyMeta.asOf)}. <Link href="/methodology">How the score is made →</Link>
        </p>
      </div>
    </ViewTransition>
  );
}

function Stat({ k, v, sub, small, children }: { k: string; v: string; sub?: string; small?: boolean; children?: ReactNode }) {
  return (
    <div className={`stat${small ? " sm" : ""}`}>
      <span className="k">{k}</span>
      <strong>{v}</strong>
      <span className="sub">{children ?? sub}</span>
    </div>
  );
}

function PartnerItem({ p, img, href, square = false }: { p: Partner; img: string | null; href: string | null; square?: boolean }) {
  const j = p.films.filter(isJudged).length;
  const h = p.films.filter(isHit).length;
  return (
    <li>
      {img ? <img src={img} alt="" width={44} height={44} loading="lazy" decoding="async" className={square ? "sq" : undefined} /> : <span className={`mono${square ? "" : " rd"}`}>{initials(p.name)}</span>}
      <span className="pl-n">
        <b>{href ? <Link href={href}>{p.name}</Link> : p.name}</b>
        <small>
          {p.films.length} film{p.films.length === 1 ? "" : "s"}
          {j ? ` · ${h} hit${h === 1 ? "" : "s"}` : ""} · {p.films[0].year}
          {p.films.length > 1 ? `–${p.films[p.films.length - 1].year}` : ""}
        </small>
      </span>
      <Tickets list={p.films.slice(-6).map(mark)} label={`Films with ${p.name}`} />
    </li>
  );
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
      <span aria-hidden> ↗</span>
    </a>
  );
}

function aboutRows(slug: string, wikiArticle: string | null): { k: string; v: ReactNode }[] {
  if (DATA_MODE !== "real") return [];
  const f = heroFacts(slug);
  const handles = socialHandles(slug);
  const igUrl = handles?.instagram?.username ? `https://www.instagram.com/${handles.instagram.username}/` : null;
  const xUrl = handles?.x?.username ? `https://x.com/${handles.x.username}` : null;
  const igReported = REPORTED_INSTAGRAM.followers[slug];
  const followers = latestFollowers(slug, [
    ...(handles?.x?.followers && handles.x.date ? [{ platform: "x", followers: handles.x.followers, date: handles.x.date, url: xUrl, source: "Wikidata" } as FollowerCount] : []),
    ...(igReported ? [{ platform: "instagram", followers: igReported, date: REPORTED_INSTAGRAM.date, url: igUrl, source: "press report" } as FollowerCount] : []),
  ]);
  const platform: Record<FollowerCount["platform"], string> = { instagram: "Instagram", x: "X", youtube: "YouTube", facebook: "Facebook" };
  const credit = HERO_PHOTOS[slug];
  const rows: { k: string; v: ReactNode }[] = [];
  if (f?.birthDate)
    rows.push({
      k: f.deathDate ? "Lived" : "Born",
      v: f.deathDate
        ? `${formatDay(f.birthDate)} – ${formatDay(f.deathDate)}${f.birthPlace ? `, born in ${f.birthPlace}` : ""}. He was ${yearsBetween(f.birthDate, f.deathDate)}.`
        : `${formatDay(f.birthDate)}${f.birthPlace ? ` in ${f.birthPlace}` : ""}. He is ${yearsBetween(f.birthDate)}.`,
    });
  else if (f?.birthPlace) rows.push({ k: "Born", v: f.birthPlace });
  const family = f ? familyLine(slug, f) : null;
  if (family) rows.push({ k: "Family", v: family });
  const awards = f?.awards?.length ? awardNames(f.awards) : [];
  if (awards.length) rows.push({ k: "Awards", v: awards.join(", ") });
  if (f?.education?.length) rows.push({ k: "Studied at", v: andList(f.education) });
  const offices = (f?.offices ?? []).filter((o, _, all) => !all.some((x) => x !== o && x.length > o.length && x.replace(/\bthe \d+\w* /i, "the ") === o)).map((o) => o.replace(/^Member of/, "member of"));
  if (f?.party?.length || offices.length) rows.push({ k: "Politics", v: [...(f?.party ?? []), ...offices].join("; ").replace(/^./, (c) => c.toUpperCase()) });
  if (followers.length)
    rows.push({
      k: "Followers",
      v: (
        <span className="ab-row">
          {followers.map((c) => (
            <span key={c.platform}>
              {platform[c.platform]} <b>{compactCount(c.followers)}</b>
              <span className="muted"> · {formatDay(c.date)}</span>
            </span>
          ))}
        </span>
      ),
    });
  const links = [
    wikiArticle && { href: `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiArticle.replace(/ /g, "_"))}`, label: "Wikipedia" },
    igUrl && { href: igUrl, label: "Instagram" },
    xUrl && { href: xUrl, label: "X" },
    f?.website && { href: f.website, label: "Official website" },
  ].filter(Boolean) as { href: string; label: string }[];
  if (links.length)
    rows.push({
      k: "Links",
      v: (
        <span className="ab-row">
          {links.map((l) => (
            <Ext key={l.label} href={l.href}>
              {l.label}
            </Ext>
          ))}
        </span>
      ),
    });
  if (credit)
    rows.push({
      k: "Photo",
      v: (
        <span>
          {credit.author}, {credit.license === "See file page" ? "free licence" : credit.license} · <Ext href={credit.page}>Wikimedia Commons</Ext>
        </span>
      ),
    });
  return rows;
}

/** "A", "A and B", "A, B and C". */
const andList = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * Wikidata says only "relative"; how they are related, where we know it. Anyone not listed here reads as
 * "related to".
 */
const KIN: Record<string, Record<string, string>> = {
  prabhas: { "Krishnam Raju": "nephew of" },
  "ram-charan": { "Allu Arjun": "cousin of" },
  "pawan-kalyan": { "Ram Charan": "uncle of", "Sai Dharam Tej": "uncle of" },
  "naga-chaitanya": { "Venkatesh Daggubati": "nephew of", "Daggubati Suresh Babu": "nephew of", "Rana Daggubati": "cousin of" },
  venkatesh: { "Naga Chaitanya": "uncle of", "Rana Daggubati": "uncle of" },
  chiranjeevi: { "Allu Rama Lingaiah": "son-in-law of" },
  "dulquer-salmaan": { "Ibrahim Kutty": "nephew of", "Ashkar Saudan": "cousin of", "Maqbool Salmaan": "cousin of" },
  mammootty: { "Ashkar Saudan": "uncle of", "Maqbool Salmaan": "uncle of" },
  "kamal-haasan": { "Anu Hasan": "uncle of" },
  "prithviraj-sukumaran": { "Poornima Indrajith": "brother-in-law of", "Prarthana Indrajith": "uncle of" },
  "ravi-teja": { "Maadhav Bhupathiraju": "uncle of" },
};

/** Family as a sentence or two: "Son of Uppalapati Surya Narayana Raju; nephew of Krishnam Raju." */
function familyLine(slug: string, f: NonNullable<ReturnType<typeof heroFacts>>): string | null {
  const parents = [f.father, f.mother].filter(Boolean) as string[];
  const kin = new Map<string, string[]>();
  for (const r of f.relatives ?? []) {
    const how = KIN[slug]?.[r] ?? "related to";
    kin.set(how, [...(kin.get(how) ?? []), r]);
  }
  const bits = [
    parents.length ? `son of ${andList(parents)}` : null,
    f.siblings?.length ? `brother of ${andList(f.siblings)}` : null,
    ...[...kin.entries()].map(([how, who]) => `${how} ${andList(who)}`),
  ].filter(Boolean) as string[];
  const own = [f.spouse?.length ? `married to ${andList(f.spouse)}` : null, f.children?.length ? `father of ${andList(f.children)}` : null].filter(Boolean) as string[];
  const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
  const out = [bits.length ? `${cap(bits.join("; "))}.` : null, own.length ? `${cap(own.join("; "))}.` : null].filter(Boolean);
  return out.length ? out.join(" ") : null;
}

/** Award names as people say them: "SIIMA", "Nandi Awards", no "in Art" suffixes, no repeats. */
function awardNames(list: string[]): string[] {
  const fix = (a: string) =>
    a
      .replace(/^South Indian International Movie Awards?$/i, "SIIMA Awards")
      .replace(/^Siima\b/i, "SIIMA Award")
      .replace(/^Nandi Award$/, "Nandi Awards")
      .replace(/ in Art$/, "")
      .replace(/^International Indian Film Academy Awards$/, "IIFA Awards")
      .replace(/^honorary doctorate$/, "Honorary doctorate");
  const out = [...new Set(list.map(fix))];
  // A general entry ("Nandi Awards") adds nothing next to a specific one ("Nandi Award for Best Actor").
  return out.filter((a) => !/Awards$/.test(a) || !out.some((b) => b !== a && b.startsWith(a.replace(/s$/, ""))));
}
